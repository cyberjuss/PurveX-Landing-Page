# One student's Sentinel environment: a Log Analytics workspace with Sentinel on
# it, a data collection rule that routes the domain controller's logs into it,
# and a read-only Entra guest so the student hunts their own data in the real
# Sentinel console. Applied once per student, with its own remote state.
#
# The two tables the cases read:
#   - SecurityEvent  <- the Windows Security channel (4624/4625/4662/4697/4720 ...)
#   - Event          <- Sysmon Operational (1/3/11/13/22) and the System log
# AMA sends the Security channel on the Microsoft-SecurityEvent stream (which
# lands in SecurityEvent) and every other Windows log on the Microsoft-Event
# stream (which lands in Event). Routing Sysmon on Microsoft-Event is what makes
# `Event | where Source == "Microsoft-Windows-Sysmon"` return rows.

terraform {
  required_version = ">= 1.6.0"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = ">= 3.100.0"
    }
    azuread = {
      source  = "hashicorp/azuread"
      version = ">= 2.47.0"
    }
  }
}

locals {
  short    = substr(replace(var.student_id, "-", ""), 0, 8)
  ws_name  = "log-purvex-${local.short}"
  dcr_name = "dcr-purvex-${local.short}"
  arc_name = "casefile-${local.short}"
}

data "azurerm_resource_group" "soc" {
  name = var.resource_group_name
}

# ---- the student's workspace + Sentinel ------------------------------------

resource "azurerm_log_analytics_workspace" "student" {
  name                = local.ws_name
  location            = var.location
  resource_group_name = data.azurerm_resource_group.soc.name
  sku                 = "PerGB2018"
  retention_in_days   = var.retention_days
  daily_quota_gb      = var.daily_quota_gb

  tags = {
    product = "range"
    role    = "student-soc"
    student = var.student_id
  }
}

resource "azurerm_sentinel_log_analytics_workspace_onboarding" "student" {
  workspace_id = azurerm_log_analytics_workspace.student.id
}

# ---- destination tables ----------------------------------------------------
# A DCR cannot route to a table that is not in the workspace yet: the create
# fails with "InvalidOutputTable". A fresh workspace has neither SecurityEvent
# nor Event until one is made, so declare both and make the DCR depend on them.
# The runtime REST path (frontend/src/lib/academy-azure.ts) does the same via
# the Tables API before its DCR PUT; this keeps the module in step with it.

resource "azurerm_log_analytics_workspace_table" "security_event" {
  workspace_id            = azurerm_log_analytics_workspace.student.id
  name                    = "SecurityEvent"
  total_retention_in_days = var.retention_days
}

resource "azurerm_log_analytics_workspace_table" "event" {
  workspace_id            = azurerm_log_analytics_workspace.student.id
  name                    = "Event"
  total_retention_in_days = var.retention_days
}

# ---- data collection rule: DC logs -> this workspace -----------------------

resource "azurerm_monitor_data_collection_rule" "student" {
  name                        = local.dcr_name
  location                    = var.location
  resource_group_name         = data.azurerm_resource_group.soc.name
  data_collection_endpoint_id = var.data_collection_endpoint_id

  destinations {
    log_analytics {
      name                  = "student-workspace"
      workspace_resource_id = azurerm_log_analytics_workspace.student.id
    }
  }

  data_sources {
    # Security channel -> SecurityEvent table.
    windows_event_log {
      name           = "security-channel"
      streams        = ["Microsoft-SecurityEvent"]
      x_path_queries = ["Security!*"]
    }
    # Sysmon Operational and the System log -> Event table. This is the line that
    # fixes the weeks whose answers live in Sysmon events (1/3/11/13/22).
    windows_event_log {
      name    = "sysmon-and-system"
      streams = ["Microsoft-Event"]
      x_path_queries = [
        "Microsoft-Windows-Sysmon/Operational!*",
        "System!*",
      ]
    }
  }

  data_flow {
    streams      = ["Microsoft-SecurityEvent"]
    destinations = ["student-workspace"]
  }
  data_flow {
    streams      = ["Microsoft-Event"]
    destinations = ["student-workspace"]
  }

  depends_on = [
    azurerm_sentinel_log_analytics_workspace_onboarding.student,
    azurerm_log_analytics_workspace_table.security_event,
    azurerm_log_analytics_workspace_table.event,
  ]
}

# Binds the DCR to the student's Arc machine. Gated: the machine only exists
# after first boot. See associate_machine in variables.tf.
resource "azurerm_monitor_data_collection_rule_association" "student" {
  count                   = var.associate_machine ? 1 : 0
  name                    = "dcra-purvex-${local.short}"
  target_resource_id      = "${data.azurerm_resource_group.soc.id}/providers/Microsoft.HybridCompute/machines/${local.arc_name}"
  data_collection_rule_id = azurerm_monitor_data_collection_rule.student.id
}

# Installs the Azure Monitor Agent on the student's Arc machine. The association
# above only tells an agent which rule to use; without the agent installed it
# binds to nothing and the workspace stays empty. Gated the same way as the
# association (the machine only exists after first boot). Mirrors the runtime
# path in frontend/src/lib/academy-azure.ts (bindDcrToArcMachine), which PUTs
# this same extension before the association.
resource "azurerm_arc_machine_extension" "ama" {
  count                     = var.associate_machine ? 1 : 0
  name                      = "AzureMonitorWindowsAgent"
  location                  = var.location
  arc_machine_id            = "${data.azurerm_resource_group.soc.id}/providers/Microsoft.HybridCompute/machines/${local.arc_name}"
  publisher                 = "Microsoft.Azure.Monitor"
  type                      = "AzureMonitorWindowsAgent"
  automatic_upgrade_enabled = true
}

# ---- the student's read-only access to their own workspace ------------------

resource "azuread_invitation" "student" {
  user_email_address = var.student_email
  redirect_url       = "https://portal.azure.com/#@/resource${azurerm_log_analytics_workspace.student.id}/logs"
  message {
    body = "Your PurveX Range analyst workspace is ready. Sign in to hunt your own lab's telemetry in Microsoft Sentinel."
  }
}

# Scoped to this one workspace: a guest can read nothing else in the tenant.
resource "azurerm_role_assignment" "student_read" {
  scope                = azurerm_log_analytics_workspace.student.id
  role_definition_name = var.sentinel_role
  principal_id         = azuread_invitation.student.user_id
}
