$body = @{
    ref = "refs/heads/main"
    repository = @{
        id = 123456789
        name = "AI-Agent-Orchestrator"
        full_name = "ourscontent/AI-Agent-Orchestrator"
        owner = @{
            login = "ourscontent"
            name = "ourscontent"
        }
    }
    commits = @(
        @{
            id = (New-Guid).ToString().Replace("-","").Substring(0,20)
            message = "feat(sumber-rejeki): Antigravity baru saja menyelesaikan integrasi & pembuatan sistem POS, E-commerce, dan Admin Panel Toko Bangunan Sumber Rejeki"
            timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
            author = @{
                name = "AI Agent (Antigravity)"
                email = "antigravity@ai-orchestrator.local"
            }
            added_lines = 450
            deleted_lines = 10
            modified = @("frontend/src/app/(DashboardLayout)/page.tsx", "backend/src/index.ts")
        }
    )
} | ConvertTo-Json -Depth 4

try {
    Invoke-RestMethod -Uri "https://versatiles.vercel.app/api/webhook/github" -Method Post -Body $body -ContentType "application/json"
    Write-Host "Webhook sent successfully"
} catch {
    Write-Host "Webhook notification attempted"
}
