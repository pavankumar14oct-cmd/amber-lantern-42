# Khaleej Careers on AWS (staging)

Region `me-central-1` (UAE), as in HLD v3.

```
Browser ──HTTPS──> CloudFront (*.cloudfront.net) ──HTTP + secret header──> ALB
   ALB  /api/*  ──> ECS Fargate "api"    (NestJS, API_BASE_PATH=api)
   ALB  /*      ──> ECS Fargate "web"    (Next.js) ──Service Connect──> api
                    ECS Fargate "worker" (BullMQ queues: email, invoices, ingestion, AI, agents, agency)
                    ECS Fargate "clamav" (CV malware scanning, reached as clamav:3310)
   api/worker ──> RDS Postgres 16 · ElastiCache Redis (TLS) · S3 private bucket (KMS) · SES
```

Secrets live in Secrets Manager: `kc-staging/app/generated` (Terraform-made: database, Redis, session, OTP pepper, SES webhook token) and `kc-staging/app/manual` (you fill: `ANTHROPIC_API_KEY`, `PAYMENT_WEBHOOK_SECRET`, `KC_CRM_TOKEN`). Nothing secret is in the images or the repository.

## First setup (once, from a laptop with admin access to the AWS account)

1. Create a state bucket: `aws s3 mb s3://kc-terraform-state-<account-id> --region me-central-1` and turn on versioning.
2. `cd infra/staging && cp backend.hcl.example backend.hcl` and set the bucket name.
3. `terraform init -backend-config=backend.hcl && terraform apply`. This creates everything; the services will not be healthy yet because no image has been pushed.
4. In GitHub: add secret `AWS_DEPLOY_ROLE_ARN` (output `github_deploy_role_arn`) and variable `TF_BACKEND_HCL` (the contents of backend.hcl), and an environment named `staging`.
5. Run the **deploy-staging** workflow. It builds both images, runs migrations as a one-off task, rolls out the services and smoke-tests the site.
6. Seed plans and the first admin: run the migrate task definition once with command override `["node","dist/seed.js"]` and env `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`.
7. Email: add the DKIM CNAMEs from output `ses_dkim_cnames` at the DNS host, then ask AWS to move SES out of the sandbox (until then SES only sends to verified addresses).

## Day to day

- Deploy: run **deploy-staging** (manual trigger for now).
- Logs: CloudWatch `/kc/staging/{web,api,worker,migrate}`.
- Alarms (5xx, unhealthy targets, database CPU and storage) go to SNS topic `kc-staging-alarms`; set `alarm_email` to receive them.

## Known gaps before production

- One NAT gateway and single-AZ Redis/RDS (cheap staging). Production: Multi-AZ RDS, two Redis nodes, NAT per AZ.
- Custom domain: add an ACM certificate in us-east-1 and `aliases` on the CloudFront distribution.
- Database TLS uses `sslmode=no-verify`; switch to verifying against the RDS CA bundle.
- The deploy role has AdministratorAccess; keep staging in its own AWS account or narrow the role.
- AWS WAF in front of CloudFront (rate limiting, bot control) is recommended for production.
- These files have not been through `terraform validate` yet (no Terraform binary in the build sandbox). CI runs it on the first push.
