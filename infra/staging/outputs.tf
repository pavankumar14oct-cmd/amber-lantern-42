output "site_url" { value = local.public_url }
output "ecr_api" { value = aws_ecr_repository.repo["api"].repository_url }
output "ecr_web" { value = aws_ecr_repository.repo["web"].repository_url }
output "cluster" { value = aws_ecs_cluster.this.name }
output "private_subnets" { value = join(",", aws_subnet.private[*].id) }
output "app_security_group" { value = aws_security_group.app.id }
output "manual_secret" {
  description = "Fill ANTHROPIC_API_KEY, PAYMENT_WEBHOOK_SECRET and KC_CRM_TOKEN here."
  value       = aws_secretsmanager_secret.manual.name
}
output "ses_dkim_cnames" {
  description = "Add these CNAME records at the DNS host so SES can send from the domain."
  value       = [for t in aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens : "${t}._domainkey.${var.email_domain} CNAME ${t}.dkim.amazonses.com"]
}
output "migrate_task_definition" { value = aws_ecs_task_definition.migrate.arn }
