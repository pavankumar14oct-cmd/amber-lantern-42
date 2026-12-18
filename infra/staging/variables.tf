variable "region" {
  type    = string
  default = "me-central-1"
}
variable "env" {
  type    = string
  default = "staging"
}
variable "image_tag" {
  description = "Image tag to run (the deploy workflow sets the git SHA)."
  type        = string
  default     = "latest"
}
variable "email_domain" {
  description = "Domain that sends email through SES, e.g. khaleejcareers.com. Its DKIM records are in the outputs."
  type        = string
  default     = "khaleejcareers.com"
}
variable "email_from" {
  type    = string
  default = "Khaleej Careers <no-reply@khaleejcareers.com>"
}
variable "ai_provider" {
  description = "stub until ANTHROPIC_API_KEY is set in the manual secret, then anthropic."
  type        = string
  default     = "stub"
}
variable "payment_provider" {
  type    = string
  default = "sandbox"
}
variable "invoice_provider" {
  type    = string
  default = "sandbox"
}
variable "db_instance_class" {
  type    = string
  default = "db.t4g.small"
}
variable "redis_node_type" {
  type    = string
  default = "cache.t4g.micro"
}
variable "web_count" {
  type    = number
  default = 1
}
variable "api_count" {
  type    = number
  default = 1
}
variable "alarm_email" {
  description = "Optional address for CloudWatch alarms (confirm the SNS email)."
  type        = string
  default     = ""
}
