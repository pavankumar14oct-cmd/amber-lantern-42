resource "aws_ecr_repository" "repo" {
  for_each             = toset(["api", "web"])
  name                 = "${local.name}-${each.key}"
  image_tag_mutability = "IMMUTABLE"
  image_scanning_configuration { scan_on_push = true }
  encryption_configuration { encryption_type = "KMS" }
}
resource "aws_ecr_lifecycle_policy" "repo" {
  for_each   = aws_ecr_repository.repo
  repository = each.value.name
  policy = jsonencode({ rules = [{ rulePriority = 1, description = "keep last 30", selection = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 30 }, action = { type = "expire" } }] })
}

resource "aws_ecs_cluster" "this" {
  name = local.name
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}
resource "aws_service_discovery_http_namespace" "this" { name = "${local.name}.internal" }

resource "aws_cloudwatch_log_group" "svc" {
  for_each          = toset(["web", "api", "worker", "migrate"])
  name              = "/kc/${var.env}/${each.key}"
  retention_in_days = 30
}

# ---- IAM ----
data "aws_iam_policy_document" "ecs_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}
resource "aws_iam_role" "execution" {
  name               = "${local.name}-ecs-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}
resource "aws_iam_role_policy_attachment" "execution" {
  role       = aws_iam_role.execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}
resource "aws_iam_role_policy" "execution_secrets" {
  role = aws_iam_role.execution.id
  policy = jsonencode({ Version = "2012-10-17", Statement = [{
    Effect = "Allow", Action = ["secretsmanager:GetSecretValue"]
    Resource = [aws_secretsmanager_secret.generated.arn, aws_secretsmanager_secret.manual.arn]
  }] })
}
# API and worker: their own bucket, send email, nothing else.
resource "aws_iam_role" "app" {
  name               = "${local.name}-app"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}
resource "aws_iam_role_policy" "app" {
  role = aws_iam_role.app.id
  policy = jsonencode({ Version = "2012-10-17", Statement = [
    { Effect = "Allow", Action = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"], Resource = "${aws_s3_bucket.private.arn}/*" },
    { Effect = "Allow", Action = ["s3:ListBucket"], Resource = aws_s3_bucket.private.arn },
    { Effect = "Allow", Action = ["ses:SendEmail", "ses:SendRawEmail"], Resource = "*", Condition = { StringLike = { "ses:FromAddress" = "*@${var.email_domain}" } } },
  ] })
}
resource "aws_iam_role" "web" {
  name               = "${local.name}-web"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

# ---- task definitions ----
locals {
  public_url = "https://${aws_cloudfront_distribution.this.domain_name}"
  api_env = [
    { name = "NODE_ENV", value = "production" },
    { name = "PORT", value = "4000" },
    { name = "API_BASE_PATH", value = "api" },
    { name = "TRUST_PROXY_HOPS", value = "2" },
    { name = "APP_URL", value = local.public_url },
    { name = "API_PUBLIC_URL", value = "${local.public_url}/api" },
    { name = "S3_BUCKET", value = aws_s3_bucket.private.bucket },
    { name = "S3_REGION", value = var.region },
    { name = "STORAGE_DRIVER", value = "s3" },
    { name = "EMAIL_PROVIDER", value = "ses" },
    { name = "EMAIL_FROM", value = var.email_from },
    { name = "AI_PROVIDER", value = var.ai_provider },
    { name = "PAYMENT_PROVIDER", value = var.payment_provider },
    { name = "INVOICE_PROVIDER", value = var.invoice_provider },
    { name = "AWS_REGION", value = var.region },
    { name = "CLAMAV_HOST", value = "clamav" },
    { name = "CLAMAV_PORT", value = "3310" },
  ]
  gen    = aws_secretsmanager_secret.generated.arn
  manual = aws_secretsmanager_secret.manual.arn
  api_secrets = concat(
    [for k in ["DATABASE_URL", "REDIS_URL", "SESSION_SECRET", "OTP_PEPPER", "SES_WEBHOOK_TOKEN"] : { name = k, valueFrom = "${local.gen}:${k}::" }],
    [for k in ["ANTHROPIC_API_KEY", "PAYMENT_WEBHOOK_SECRET", "KC_CRM_TOKEN"] : { name = k, valueFrom = "${local.manual}:${k}::" }],
  )
  logs = { for k, g in aws_cloudwatch_log_group.svc : k => { logDriver = "awslogs", options = { "awslogs-group" = g.name, "awslogs-region" = var.region, "awslogs-stream-prefix" = k } } }
  api_image = "${aws_ecr_repository.repo["api"].repository_url}:${var.image_tag}"
}

resource "aws_ecs_task_definition" "api" {
  family                   = "${local.name}-api"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = 512
  memory                   = 1024
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.app.arn
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }
  container_definitions = jsonencode([{
    name = "api", image = local.api_image, essential = true
    portMappings     = [{ name = "api", containerPort = 4000, protocol = "tcp", appProtocol = "http" }]
    environment      = local.api_env, secrets = local.api_secrets, logConfiguration = local.logs["api"]
    readonlyRootFilesystem = true
    mountPoints      = [{ sourceVolume = "tmp", containerPath = "/tmp" }]
  }])
  volume { name = "tmp" }
}
resource "aws_ecs_task_definition" "worker" {
  family                   = "${local.name}-worker"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = 512
  memory                   = 1024
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.app.arn
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }
  container_definitions = jsonencode([{
    name = "worker", image = local.api_image, essential = true, command = ["node", "dist/worker.js"]
    environment = local.api_env, secrets = local.api_secrets, logConfiguration = local.logs["worker"]
    readonlyRootFilesystem = true
    mountPoints = [{ sourceVolume = "tmp", containerPath = "/tmp" }]
  }])
  volume { name = "tmp" }
}
# Run once per deploy, before the services update (see .github/workflows/deploy-staging.yml).
resource "aws_ecs_task_definition" "migrate" {
  family                   = "${local.name}-migrate"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = 256
  memory                   = 512
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.app.arn
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }
  container_definitions = jsonencode([{
    name = "migrate", image = local.api_image, essential = true, command = ["node", "../../packages/db/dist/migrate.js"]
    environment = local.api_env, secrets = local.api_secrets, logConfiguration = local.logs["migrate"]
  }])
}
resource "aws_ecs_task_definition" "web" {
  family                   = "${local.name}-web"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = 512
  memory                   = 1024
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.web.arn
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }
  container_definitions = jsonencode([{
    name = "web", image = "${aws_ecr_repository.repo["web"].repository_url}:${var.image_tag}", essential = true
    portMappings = [{ name = "web", containerPort = 3000, protocol = "tcp" }]
    environment = [
      { name = "NODE_ENV", value = "production" },
      { name = "PORT", value = "3000" },
      # Server-rendered pages call the API inside the VPC through ECS Service Connect.
      { name = "API_INTERNAL_URL", value = "http://api:4000/api" },
    ]
    logConfiguration = local.logs["web"]
  }])
}

# ---- services ----
resource "aws_ecs_service" "api" {
  name                   = "api"
  cluster                = aws_ecs_cluster.this.id
  task_definition        = aws_ecs_task_definition.api.arn
  desired_count          = var.api_count
  launch_type            = "FARGATE"
  enable_execute_command = false
  network_configuration {
    subnets         = aws_subnet.private[*].id
    security_groups = [aws_security_group.app.id]
  }
  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = 4000
  }
  service_connect_configuration {
    enabled   = true
    namespace = aws_service_discovery_http_namespace.this.arn
    service {
      port_name = "api"
      client_alias {
        port     = 4000
        dns_name = "api"
      }
    }
  }
  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }
  lifecycle { ignore_changes = [desired_count] }
}
resource "aws_ecs_service" "worker" {
  name            = "worker"
  cluster         = aws_ecs_cluster.this.id
  task_definition = aws_ecs_task_definition.worker.arn
  desired_count   = 1
  launch_type     = "FARGATE"
  network_configuration {
    subnets         = aws_subnet.private[*].id
    security_groups = [aws_security_group.app.id]
  }
  service_connect_configuration {
    enabled   = true
    namespace = aws_service_discovery_http_namespace.this.arn
  }
  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }
}
resource "aws_ecs_service" "web" {
  name            = "web"
  cluster         = aws_ecs_cluster.this.id
  task_definition = aws_ecs_task_definition.web.arn
  desired_count   = var.web_count
  launch_type     = "FARGATE"
  network_configuration {
    subnets         = aws_subnet.private[*].id
    security_groups = [aws_security_group.app.id]
  }
  load_balancer {
    target_group_arn = aws_lb_target_group.web.arn
    container_name   = "web"
    container_port   = 3000
  }
  service_connect_configuration {
    enabled   = true
    namespace = aws_service_discovery_http_namespace.this.arn
  }
  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }
  lifecycle { ignore_changes = [desired_count] }
  depends_on = [aws_ecs_service.api]
}

# ---- ClamAV: CV malware scanning (HLD s10). Without it, uploads stay "pending" in production. ----
resource "aws_cloudwatch_log_group" "clamav" {
  name              = "/kc/${var.env}/clamav"
  retention_in_days = 14
}
resource "aws_ecs_task_definition" "clamav" {
  family                   = "${local.name}-clamav"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = 1024
  memory                   = 3072 # clamd keeps the signature database in memory
  execution_role_arn       = aws_iam_role.execution.arn
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }
  container_definitions = jsonencode([{
    name = "clamav", image = "clamav/clamav:stable", essential = true
    portMappings = [{ name = "clamav", containerPort = 3310, protocol = "tcp" }]
    logConfiguration = { logDriver = "awslogs", options = { "awslogs-group" = aws_cloudwatch_log_group.clamav.name, "awslogs-region" = var.region, "awslogs-stream-prefix" = "clamav" } }
  }])
}
resource "aws_ecs_service" "clamav" {
  name            = "clamav"
  cluster         = aws_ecs_cluster.this.id
  task_definition = aws_ecs_task_definition.clamav.arn
  desired_count   = 1
  launch_type     = "FARGATE"
  network_configuration {
    subnets         = aws_subnet.private[*].id
    security_groups = [aws_security_group.app.id]
  }
  service_connect_configuration {
    enabled   = true
    namespace = aws_service_discovery_http_namespace.this.arn
    service {
      port_name = "clamav"
      client_alias {
        port     = 3310
        dns_name = "clamav"
      }
    }
  }
}
