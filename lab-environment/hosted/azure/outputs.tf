output "workspace_id" {
  description = "ARM resource id of the student's workspace."
  value       = azurerm_log_analytics_workspace.student.id
}

output "workspace_customer_id" {
  description = "The workspace GUID (Customer ID) used in KQL cross-workspace queries and for Range's query proxy."
  value       = azurerm_log_analytics_workspace.student.workspace_id
}

output "data_collection_rule_id" {
  description = "DCR id, for the post-first-boot association if Range makes it instead of a second apply."
  value       = azurerm_monitor_data_collection_rule.student.id
}

output "arc_machine_name" {
  description = "The name the pod registers under (azcmagent --resource-name). The DCR association targets this."
  value       = local.arc_name
}

output "guest_user_id" {
  description = "Object id of the invited guest, for lifecycle/deprovisioning."
  value       = azuread_invitation.student.user_id
}
