# KhitFlow Multi-Cloud Infrastructure

KhitFlow uses standard non-root OCI containers (`backend/Dockerfile`, `frontend/Dockerfile`) and PostgreSQL 16 so you can deploy identically across **GCP**, **AWS**, or any container platform (Fly.io, Railway, DigitalOcean, Kubernetes).

## Recommended Regions for Myanmar Latency
- **GCP**: `asia-southeast1` (Singapore)
- **AWS**: `ap-southeast-1` (Singapore)

## Deploy to GCP Cloud Run
```bash
cd infra/gcp-cloud-run
terraform init
terraform apply -var="project_id=<YOUR_GCP_PROJECT>" \
  -var="backend_image=asia-southeast1-docker.pkg.dev/<PROJECT>/khitflow/backend:latest" \
  -var="frontend_image=asia-southeast1-docker.pkg.dev/<PROJECT>/khitflow/frontend:latest"
```

## Deploy to AWS ECS Fargate
```bash
cd infra/aws-ecs
terraform init
terraform apply -var="backend_image=<ACCOUNT>.dkr.ecr.ap-southeast-1.amazonaws.com/khitflow-backend:latest" \
  -var='vpc_subnet_ids=["subnet-..."]' \
  -var='security_group_ids=["sg-..."]'
```

Store `SECRET_KEY`, `FERNET_KEY`, `DATABASE_URL`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, and `TYPESAFE_API_KEY` in **GCP Secret Manager** or **AWS Secrets Manager** — never in Terraform state or Git.
