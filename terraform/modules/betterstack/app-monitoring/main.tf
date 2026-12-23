# Log destination of the backend. Better Stack only accepts DigitalOcean sources in the EU.
resource "betterstack_source" "this" {
  name        = "${var.name}-backend"
  platform    = "digitalocean"
  data_region = "europe"
}

# Share of backend requests that fail with a 5xx, without health checks. 0 below 20 requests.
resource "betterstack_exploration" "error_rate" {
  name        = "${var.name}-5xx-rate"
  source_id   = betterstack_source.this.id
  source_type = "logs"
  chart       = { chart_type = "line_chart" }

  queries = [{
    query_type = "sql_expression"
    sql_query  = <<-SQL
      SELECT {{time}} AS time,
             if(count(*) >= 20,
                countIf(JSONExtract(raw, 'status', 'Nullable(Int32)') >= 500) / count(*),
                0) AS value
      FROM {{source}}
      WHERE dt BETWEEN {{start_time}} AND {{end_time}}
        AND JSONExtract(raw, 'status', 'Nullable(Int32)') IS NOT NULL
        AND JSONExtract(raw, 'URI', 'Nullable(String)') != '/healthz'
      GROUP BY time
    SQL
  }]
}

resource "betterstack_alert" "error_rate" {
  exploration_id       = betterstack_exploration.error_rate.id
  name                 = "${var.name}: 5xx rate above ${var.error_rate_threshold * 100}%"
  alert_type           = "threshold"
  operator             = "higher_than"
  value                = var.error_rate_threshold
  source_variable      = "source:${betterstack_source.this.id}:logs"
  query_period         = 300
  aggregation_interval = 300
  check_period         = 60
  confirmation_period  = 0
  recovery_period      = 300
  # Lets an open incident recover when traffic stops.
  on_missing_data = "treat_as_zero"
  # Slack is not set here: it comes from the Slack integration in Better Stack (see README, Logs).
  email = true
}
