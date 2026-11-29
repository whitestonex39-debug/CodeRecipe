using System.Data;
using System.Text.Json;
using Microsoft.Data.SqlClient;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy.WithOrigins("http://localhost:4200", "http://127.0.0.1:4200").AllowAnyMethod().AllowAnyHeader()));
var app = builder.Build();
app.Use(async (context, next) => {
    try { await next(); }
    catch (SqlException ex) {
        app.Logger.LogError(ex, "SQL Server request failed");
        if (!context.Response.HasStarted) {
            context.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
            await context.Response.WriteAsJsonAsync(new { message = ex.Number == 208 ? "必要なテーブルがありません。002・003のSQLを対象データベースで実行してください。" : "SQL Serverの接続または操作に失敗しました。接続先と権限を確認してください。" });
        }
    }
});
app.UseCors();
var connectionString = builder.Configuration.GetConnectionString("CodeRecipe") ?? throw new InvalidOperationException("ConnectionStrings:CodeRecipe is required.");

app.MapGet("/api/recipes", async () => {
    await using var connection = new SqlConnection(connectionString);
    await connection.OpenAsync();
    await using var cmd = new SqlCommand("SELECT Id, Payload FROM dbo.RecipeDocuments ORDER BY CreatedAt DESC", connection);
    await using var reader = await cmd.ExecuteReaderAsync();
    var recipes = new List<object>();
    while (await reader.ReadAsync()) recipes.Add(new { id = reader.GetGuid(0), data = JsonSerializer.Deserialize<JsonElement>(reader.GetString(1)) });
    return Results.Ok(recipes);
});
app.MapGet("/api/recipes/{id:guid}", async (Guid id) => {
    await using var connection = new SqlConnection(connectionString); await connection.OpenAsync();
    await using var cmd = new SqlCommand("SELECT Payload FROM dbo.RecipeDocuments WHERE Id = @id", connection);
    cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id;
    var payload = await cmd.ExecuteScalarAsync() as string;
    return payload is null ? Results.NotFound() : Results.Ok(new { id, data = JsonSerializer.Deserialize<JsonElement>(payload) });
});
app.MapPost("/api/recipes", async (JsonElement data) => {
    if (!data.TryGetProperty("title", out var title) || title.ValueKind != JsonValueKind.String || string.IsNullOrWhiteSpace(title.GetString())) return Results.BadRequest(new { message = "レシピ名を入力してください。" });
    var id = Guid.NewGuid(); await using var connection = new SqlConnection(connectionString); await connection.OpenAsync();
    await using var cmd = new SqlCommand("INSERT INTO dbo.RecipeDocuments (Id, Payload) VALUES (@id, @payload)", connection);
    cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id; cmd.Parameters.Add("@payload", SqlDbType.NVarChar, -1).Value = data.GetRawText();
    await cmd.ExecuteNonQueryAsync(); return Results.Created($"/api/recipes/{id}", new { id, data });
});
app.MapPut("/api/recipes/{id:guid}", async (Guid id, JsonElement data) => {
    if (!data.TryGetProperty("title", out var title) || title.ValueKind != JsonValueKind.String || string.IsNullOrWhiteSpace(title.GetString())) return Results.BadRequest(new { message = "レシピ名を入力してください。" });
    await using var connection = new SqlConnection(connectionString); await connection.OpenAsync();
    await using var cmd = new SqlCommand("UPDATE dbo.RecipeDocuments SET Payload = @payload, UpdatedAt = SYSUTCDATETIME() WHERE Id = @id", connection);
    cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id; cmd.Parameters.Add("@payload", SqlDbType.NVarChar, -1).Value = data.GetRawText();
    return await cmd.ExecuteNonQueryAsync() == 0 ? Results.NotFound() : Results.NoContent();
});
app.MapDelete("/api/recipes/{id:guid}", async (Guid id) => {
    await using var connection = new SqlConnection(connectionString); await connection.OpenAsync();
    await using var cmd = new SqlCommand("DELETE FROM dbo.RecipeDocuments WHERE Id = @id", connection);
    cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id;
    return await cmd.ExecuteNonQueryAsync() == 0 ? Results.NotFound() : Results.NoContent();
});
app.MapGet("/api/folders", async () => {
    await using var c = new SqlConnection(connectionString); await c.OpenAsync();
    await using var cmd = new SqlCommand("SELECT Id, Name, ParentId FROM dbo.AppFolders ORDER BY Name", c); await using var r = await cmd.ExecuteReaderAsync();
    var items = new List<object>(); while (await r.ReadAsync()) items.Add(new { id = r.GetGuid(0), name = r.GetString(1), parentId = r.IsDBNull(2) ? (Guid?)null : r.GetGuid(2) }); return Results.Ok(items);
});
app.MapPost("/api/folders", async (FolderInput input) => {
    if (string.IsNullOrWhiteSpace(input.Name) || input.Name.Length > 200) return Results.BadRequest();
    var id = Guid.NewGuid(); await using var c = new SqlConnection(connectionString); await c.OpenAsync();
    await using var cmd = new SqlCommand("INSERT INTO dbo.AppFolders(Id, Name, ParentId) VALUES (@id, @name, @parent)", c);
    cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id; cmd.Parameters.Add("@name", SqlDbType.NVarChar, 200).Value = input.Name.Trim(); cmd.Parameters.Add("@parent", SqlDbType.UniqueIdentifier).Value = (object?)input.ParentId ?? DBNull.Value;
    await cmd.ExecuteNonQueryAsync(); return Results.Ok(new { id, name = input.Name.Trim(), parentId = input.ParentId });
});
app.MapPut("/api/folders/{id:guid}", async (Guid id, FolderRenameInput input) => {
    if (string.IsNullOrWhiteSpace(input.Name) || input.Name.Trim().Length > 200) return Results.BadRequest(new { message = "フォルダ名を1〜200文字で入力してください。" });
    await using var c = new SqlConnection(connectionString); await c.OpenAsync();
    await using var cmd = new SqlCommand("UPDATE dbo.AppFolders SET Name=@name WHERE Id=@id", c);
    cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id;
    cmd.Parameters.Add("@name", SqlDbType.NVarChar, 200).Value = input.Name.Trim();
    return await cmd.ExecuteNonQueryAsync() == 0 ? Results.NotFound() : Results.NoContent();
});
app.MapDelete("/api/folders/{id:guid}", async (Guid id) => {
    await using var c = new SqlConnection(connectionString); await c.OpenAsync();
    await using var transaction = (SqlTransaction)await c.BeginTransactionAsync(IsolationLevel.Serializable);
    await using var cmd = new SqlCommand("IF EXISTS (SELECT 1 FROM dbo.AppFolders WHERE ParentId=@id) OR EXISTS (SELECT 1 FROM dbo.RecipeDocuments WHERE JSON_VALUE(Payload, '$.folder') = CONVERT(nvarchar(36), @id)) SELECT -1 ELSE BEGIN DELETE FROM dbo.AppFolders WHERE Id=@id; SELECT @@ROWCOUNT END", c, transaction);
    cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id;
    var result = Convert.ToInt32(await cmd.ExecuteScalarAsync());
    await transaction.CommitAsync();
    return result == -1 ? Results.Conflict(new { message = "子フォルダまたはレシピがあるため削除できません。先に移動または削除してください。" }) : result == 0 ? Results.NotFound() : Results.NoContent();
});
app.MapGet("/api/repositories", async () => {
    await using var c = new SqlConnection(connectionString); await c.OpenAsync(); await using var cmd = new SqlCommand("SELECT Id, Name, LocalPath, RemoteUrl FROM dbo.RegisteredRepositories ORDER BY Name", c); await using var r = await cmd.ExecuteReaderAsync();
    var items = new List<object>(); while (await r.ReadAsync()) items.Add(new { id = r.GetGuid(0), name = r.GetString(1), localPath = r.GetString(2), remoteUrl = r.IsDBNull(3) ? null : r.GetString(3) }); return Results.Ok(items);
});
app.MapPost("/api/repositories", async (RepositoryInput input) => {
    if (string.IsNullOrWhiteSpace(input.Name) || input.Name.Trim().Length > 200 || string.IsNullOrWhiteSpace(input.LocalPath) || input.LocalPath.Length > 2048 || input.RemoteUrl?.Length > 2048) return Results.BadRequest(new { message = "リポジトリ名とローカルパスを確認してください。" });
    var localPath = input.LocalPath.Trim().Trim('"');
    if (!Path.IsPathFullyQualified(localPath) || !Directory.Exists(localPath) || (!Directory.Exists(Path.Combine(localPath, ".git")) && !File.Exists(Path.Combine(localPath, ".git")))) return Results.BadRequest(new { message = "Git管理されているローカルフォルダの絶対パスを指定してください。" });
    var id = Guid.NewGuid(); await using var c = new SqlConnection(connectionString); await c.OpenAsync(); await using var cmd = new SqlCommand("INSERT INTO dbo.RegisteredRepositories(Id, Name, LocalPath, RemoteUrl) VALUES (@id, @name, @path, @url)", c);
    cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id; cmd.Parameters.Add("@name", SqlDbType.NVarChar, 200).Value = input.Name.Trim(); cmd.Parameters.Add("@path", SqlDbType.NVarChar, 2048).Value = Path.GetFullPath(localPath); cmd.Parameters.Add("@url", SqlDbType.NVarChar, 2048).Value = string.IsNullOrWhiteSpace(input.RemoteUrl) ? DBNull.Value : input.RemoteUrl.Trim(); await cmd.ExecuteNonQueryAsync(); return Results.Ok(new { id });
});
app.MapDelete("/api/repositories/{id:guid}", async (Guid id) => { await using var c = new SqlConnection(connectionString); await c.OpenAsync(); await using var cmd = new SqlCommand("DELETE FROM dbo.RegisteredRepositories WHERE Id=@id", c); cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id; return await cmd.ExecuteNonQueryAsync() == 0 ? Results.NotFound() : Results.NoContent(); });
app.MapPost("/api/repositories/{id:guid}/open", async (Guid id, OpenIdeInput input, HttpContext context) => {
    if (context.Connection.RemoteIpAddress is null || !System.Net.IPAddress.IsLoopback(context.Connection.RemoteIpAddress)) return Results.Forbid();
    if (input.Ide is not ("VS Code" or "Visual Studio")) return Results.BadRequest();
    var candidates = new List<string>();
    if (input.Ide == "VS Code") {
        candidates.Add(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Microsoft VS Code", "Code.exe"));
        candidates.Add(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft VS Code", "Code.exe"));
    } else {
        var root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft Visual Studio");
        foreach (var year in new[] { "2022", "2019", "18" }) foreach (var edition in new[] { "Community", "Professional", "Enterprise" }) candidates.Add(Path.Combine(root, year, edition, "Common7", "IDE", "devenv.exe"));
    }
    var executable = candidates.FirstOrDefault(File.Exists);
    if (executable is null) return Results.Problem("IDEの実行ファイルが見つかりません。インストール先を確認してください。");
    await using var c = new SqlConnection(connectionString); await c.OpenAsync(); await using var cmd = new SqlCommand("SELECT LocalPath FROM dbo.RegisteredRepositories WHERE Id=@id", c); cmd.Parameters.Add("@id", SqlDbType.UniqueIdentifier).Value = id; var path = await cmd.ExecuteScalarAsync() as string; if (path is null || !Directory.Exists(path)) return Results.NotFound();
    try { var start = new System.Diagnostics.ProcessStartInfo { FileName = executable, UseShellExecute = false, CreateNoWindow = true }; start.ArgumentList.Add(path); System.Diagnostics.Process.Start(start); return Results.NoContent(); } catch { return Results.Problem("IDEを起動できません。インストール先を確認してください。"); }
});
app.Run();

record FolderInput(string Name, Guid? ParentId);
record FolderRenameInput(string Name);
record RepositoryInput(string Name, string LocalPath, string? RemoteUrl);
record OpenIdeInput(string Ide);

