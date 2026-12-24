terraform {
  required_version = ">= 1.8"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.70"
    }
  }
}

variable "aws_region" {
  type    = string
  default = "ap-southeast-1"
}
variable "backend_image" { type = string }
variable "vpc_subnet_ids" { type = list(string) }
variable "security_group_ids" { type = list(string) }

provider "aws" {
  region = var.aws_region
}

resource "aws_ecs_cluster" "khitflow" {
  name = "khitflow"
}

resource "aws_iam_role" "ecs_exec" {
  name = "khitflow-ecs-exec-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_exec_policy" {
  role       = aws_iam_role.ecs_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_ecs_task_definition" "backend" {
  family                   = "khitflow-backend"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "512"
  memory                   = "1024"
  execution_role_arn       = aws_iam_role.ecs_exec.arn

  container_definitions = jsonencode([{
    name      = "backend"
    image     = var.backend_image
    essential = true
    portMappings = [{
      containerPort = 8000
      protocol      = "tcp"
    }]
    environment = [{ name = "APP_ENV", value = "production" }]
  }])
}

resource "aws_ecs_service" "backend" {
  name            = "khitflow-backend"
  cluster         = aws_ecs_cluster.khitflow.id
  task_definition = aws_ecs_task_definition.backend.arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = var.vpc_subnet_ids
    security_groups  = var.security_group_ids
    assign_public_ip = true
  }
}

output "ecs_cluster_name" { value = aws_ecs_cluster.khitflow.name }
