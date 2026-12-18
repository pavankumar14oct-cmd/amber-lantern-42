# Khaleej Careers staging on AWS me-central-1 (UAE), per HLD v3.
# CloudFront (HTTPS) -> ALB -> ECS Fargate (web, api, worker) -> RDS Postgres 16, ElastiCache Redis, S3, SES.
terraform {
  required_version = ">= 1.10"
  required_providers {
    aws    = { source = "hashicorp/aws", version = ">= 6.0, < 7.0" }
    random = { source = "hashicorp/random", version = ">= 3.6" }
  }
  # State: create the bucket once, then `terraform init -backend-config=backend.hcl` (see README.md).
  backend "s3" {}
}

provider "aws" {
  region = var.region
  default_tags { tags = { Project = "khaleej-careers", Environment = var.env, ManagedBy = "terraform" } }
}

locals {
  name = "kc-${var.env}"
  azs  = slice(data.aws_availability_zones.this.names, 0, 2)
}
data "aws_availability_zones" "this" { state = "available" }
data "aws_caller_identity" "me" {}
