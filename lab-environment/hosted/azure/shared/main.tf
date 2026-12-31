# Shared SOC stack: the resources every student's environment points at, applied
# once (its own state), not per student. It owns the resource group and the one
# Data Collection Endpoint per region; the per-student module in ../ takes the
# endpoint id as an input.

terraform {
  required_version = ">= 1.6.0"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = ">= 3.100.0"
    }
  }
}

provider "azurerm" {
  features {}
}

variable "location" {
  type    = string
  default = "eastus"
}

variable "resource_group_name" {
  type    = string
  default = "rg-purvex-soc"
}

resource "azurerm_resource_group" "soc" {
  name     = var.resource_group_name
  location = var.location
  tags = {
    product = "range"
    role    = "student-soc"
  }
}

# One endpoint per region, shared by every student's DCR. The Arc agent (AMA)
# talks to this to deliver logs; it is the only ingestion endpoint pods reach, so
# the labs' egress allowlist must permit it along with the Arc service endpoints.
resource "azurerm_monitor_data_collection_endpoint" "soc" {
  name                          = "dce-purvex-${var.location}"
  resource_group_name           = azurerm_resource_group.soc.name
  location                      = var.location
  public_network_access_enabled = true
  description                   = "Shared ingestion endpoint for student SOC workspaces."
}

output "resource_group_name" {
  value = azurerm_resource_group.soc.name
}

output "data_collection_endpoint_id" {
  description = "Pass this into the per-student module's data_collection_endpoint_id."
  value       = azurerm_monitor_data_collection_endpoint.soc.id
}
