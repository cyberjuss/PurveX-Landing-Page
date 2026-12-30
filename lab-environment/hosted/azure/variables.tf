# Inputs for one student's Sentinel environment. The module is applied once per
# student (own remote state, keyed by student_id), from the sign-up workflow.

variable "student_id" {
  description = "The Range user id. Names every resource and tags the Arc machine the DCR binds to."
  type        = string
}

variable "student_email" {
  description = "The student's email. Invited as an Entra B2B guest and given read on their own workspace only."
  type        = string
}

variable "location" {
  description = "Azure region. Must match the Arc machine's --location and the labs' egress allowlist."
  type        = string
  default     = "eastus"
}

variable "resource_group_name" {
  description = "Shared resource group that holds every student's SOC resources (e.g. rg-purvex-soc)."
  type        = string
}

variable "data_collection_endpoint_id" {
  description = "Shared Data Collection Endpoint resource id, one per region. Created once by endpoint.tf in the shared stack."
  type        = string
}

variable "daily_quota_gb" {
  description = "Per-workspace ingestion cap. A student controls the DC event log, so this bounds a poisoned or runaway lab's bill. -1 is no cap."
  type        = number
  default     = 1
}

variable "retention_days" {
  description = "How long a student's logs are kept. 30 is the free tier."
  type        = number
  default     = 30
}

variable "associate_machine" {
  description = <<-EOT
    Bind the DCR to the student's Arc machine. The machine only exists after the
    pod's first boot runs `azcmagent connect`, so sign-up applies with this false
    (workspace + DCR + guest), and the binding is made afterwards: either a
    second apply with this true once the machine has registered, or Range calling
    the association API, or the tag-based Azure Policy in policy.tf. Left false,
    nothing references a machine that may not exist yet.
  EOT
  type        = bool
  default     = false
}

variable "sentinel_role" {
  description = "Role given to the student on their own workspace. Reader is read-only hunting; raise only if an exercise needs rule creation."
  type        = string
  default     = "Microsoft Sentinel Reader"
}
