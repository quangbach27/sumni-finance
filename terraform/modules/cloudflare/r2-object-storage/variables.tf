variable "account_id" {
  description = "Cloudflare account id."
  type        = string
}

variable "buckets" {
  description = "Buckets by any unique key. Both settings map a prefix to days: lock_days keeps objects from being changed or deleted, expire_after_days deletes them. Other objects are kept, unlocked."
  type = map(object({
    name              = string
    location          = optional(string, "apac")
    lock_days         = optional(map(number), {})
    expire_after_days = optional(map(number), {})
  }))

  validation {
    condition = alltrue(flatten([
      for bucket in values(var.buckets) : [
        for rules in [bucket.lock_days, bucket.expire_after_days] : [
          for prefix, days in rules : prefix != "" && days >= 1
        ]
      ]
    ]))
    error_message = "lock_days and expire_after_days need a prefix that is not empty (it would match the whole bucket) and at least 1 day."
  }

  validation {
    condition = alltrue(flatten([
      for bucket in values(var.buckets) : [
        for prefix, days in bucket.expire_after_days : days > lookup(bucket.lock_days, prefix, 0)
      ]
    ]))
    error_message = "expire_after_days must be longer than lock_days of the same prefix, so that objects are unlocked when they expire."
  }
}
