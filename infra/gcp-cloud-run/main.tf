terraform {
  required_version = ">= 1.8"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
  }
}

variable "project_id" { type = string }
variable "region" {
  type    = string
  default = "asia-southeast1"
}
variable "backend_image" { type = string }
variable "frontend_image" { type = string }

provider "google" {
  project = var.project_id
  region  = var.region
}

resource "google_service_account" "backend" {
  account_id   = "khitflow-backend-sa"
  display_name = "KhitFlow Backend Cloud Run SA"
}

resource "google_cloud_run_v2_service" "backend" {
  name     = "khitflow-backend"
  location = var.region

  template {
    service_account = google_service_account.backend.email
    scaling {
      min_instance_count = 0
      max_instance_count = 10
    }
    containers {
      image = var.backend_image
      ports { container_port = 8000 }
      env {
        name  = "APP_ENV"
        value = "production"
      }
    }
  }
}

resource "google_cloud_run_v2_service" "frontend" {
  name     = "khitflow-frontend"
  location = var.region

  template {
    containers {
      image = var.frontend_image
      ports { container_port = 8080 }
    }
  }
}

output "backend_url" { value = google_cloud_run_v2_service.backend.uri }
output "frontend_url" { value = google_cloud_run_v2_service.frontend.uri }
