resource "random_password" "session" {
  length  = 48
  special = false
}
resource "random_password" "pepper" {
  length  = 32
  special = false
}
resource "random_password" "origin" {
  length  = 40
  special = false
}
resource "random_password" "ses_webhook" {
  length  = 40
  special = false
}

# Values Terraform generates. Rotating one = taint the random_password and apply.
resource "aws_secretsmanager_secret" "generated" {
  name                    = "${local.name}/app/generated"
  recovery_window_in_days = 7
}
resource "aws_secretsmanager_secret_version" "generated" {
  secret_id = aws_secretsmanager_secret.generated.id
  secret_string = jsonencode({
    DATABASE_URL      = "postgres://kc:${random_password.db.result}@${aws_db_instance.this.address}:5432/kc?sslmode=no-verify"
    REDIS_URL         = "rediss://:${random_password.redis.result}@${aws_elasticache_replication_group.this.primary_endpoint_address}:6379/0"
    SESSION_SECRET    = random_password.session.result
    OTP_PEPPER        = random_password.pepper.result
    SES_WEBHOOK_TOKEN = random_password.ses_webhook.result
  })
}

# Values from third parties. Terraform creates placeholders once; fill them in the AWS console, Terraform never overwrites them.
resource "aws_secretsmanager_secret" "manual" {
  name                    = "${local.name}/app/manual"
  recovery_window_in_days = 7
}
resource "aws_secretsmanager_secret_version" "manual" {
  secret_id = aws_secretsmanager_secret.manual.id
  secret_string = jsonencode({
    ANTHROPIC_API_KEY      = "unset"
    PAYMENT_WEBHOOK_SECRET = "unset-${random_password.origin.result}"
    KC_CRM_TOKEN           = "unset"
  })
  lifecycle { ignore_changes = [secret_string] }
}
