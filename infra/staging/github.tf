# Lets GitHub Actions in the project repository deploy staging without stored AWS keys.
variable "github_repo" {
  description = "owner/name of the repository allowed to deploy"
  type        = string
  default     = "Xeroura-Technologies-PVT-Limited/khaleej-careers"
}
variable "create_github_oidc_provider" {
  description = "false if the account already has the token.actions.githubusercontent.com provider"
  type        = bool
  default     = true
}
resource "aws_iam_openid_connect_provider" "github" {
  count          = var.create_github_oidc_provider ? 1 : 0
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}
data "aws_iam_openid_connect_provider" "github" {
  count = var.create_github_oidc_provider ? 0 : 1
  url   = "https://token.actions.githubusercontent.com"
}
locals { github_oidc_arn = var.create_github_oidc_provider ? aws_iam_openid_connect_provider.github[0].arn : data.aws_iam_openid_connect_provider.github[0].arn }

resource "aws_iam_role" "deploy" {
  name = "${local.name}-github-deploy"
  assume_role_policy = jsonencode({ Version = "2012-10-17", Statement = [{
    Effect = "Allow", Action = "sts:AssumeRoleWithWebIdentity", Principal = { Federated = local.github_oidc_arn }
    Condition = {
      StringEquals = { "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com" }
      # Only the main branch and the staging environment may deploy.
      StringLike = { "token.actions.githubusercontent.com:sub" = ["repo:${var.github_repo}:ref:refs/heads/main", "repo:${var.github_repo}:environment:staging"] }
    }
  }] })
}
# Terraform manages the whole stack, so the deploy role needs broad rights in this account.
# Keep staging in its own AWS account, or narrow this before production.
resource "aws_iam_role_policy_attachment" "deploy" {
  role       = aws_iam_role.deploy.name
  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
}
output "github_deploy_role_arn" { value = aws_iam_role.deploy.arn }
