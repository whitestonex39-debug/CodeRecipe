-- CodeRecipe schema. Run in the intended SQL Server database.
SET XACT_ABORT ON;
BEGIN TRANSACTION;

CREATE TABLE dbo.Repositories (
    Id uniqueidentifier NOT NULL CONSTRAINT PK_Repositories PRIMARY KEY,
    Name nvarchar(200) NOT NULL,
    LocalPath nvarchar(2048) NULL,
    RemoteUrl nvarchar(2048) NULL,
    CreatedAt datetime2 NOT NULL CONSTRAINT DF_Repositories_CreatedAt DEFAULT SYSUTCDATETIME()
);
CREATE TABLE dbo.RecipeFolders (
    Id uniqueidentifier NOT NULL CONSTRAINT PK_RecipeFolders PRIMARY KEY,
    ParentId uniqueidentifier NULL,
    Name nvarchar(200) NOT NULL,
    CONSTRAINT FK_RecipeFolders_Parent FOREIGN KEY (ParentId) REFERENCES dbo.RecipeFolders(Id)
);
CREATE TABLE dbo.Recipes (
    Id uniqueidentifier NOT NULL CONSTRAINT PK_Recipes PRIMARY KEY,
    FolderId uniqueidentifier NULL,
    RepositoryId uniqueidentifier NULL,
    Title nvarchar(200) NOT NULL,
    Ide nvarchar(100) NULL,
    SourcePath nvarchar(2048) NULL,
    SourceCode nvarchar(max) NULL,
    CodeComment nvarchar(max) NULL,
    Notes nvarchar(max) NULL,
    Materials nvarchar(max) NULL,
    RequestExample nvarchar(max) NULL,
    ResponseExample nvarchar(max) NULL,
    TableNotes nvarchar(max) NULL,
    QueryText nvarchar(max) NULL,
    QueryResult nvarchar(max) NULL,
    CreatedAt datetime2 NOT NULL CONSTRAINT DF_Recipes_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt datetime2 NOT NULL CONSTRAINT DF_Recipes_UpdatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Recipes_Folder FOREIGN KEY (FolderId) REFERENCES dbo.RecipeFolders(Id),
    CONSTRAINT FK_Recipes_Repository FOREIGN KEY (RepositoryId) REFERENCES dbo.Repositories(Id)
);
CREATE TABLE dbo.RecipeCategories (
    RecipeId uniqueidentifier NOT NULL,
    Category nvarchar(100) NOT NULL,
    CONSTRAINT PK_RecipeCategories PRIMARY KEY (RecipeId, Category),
    CONSTRAINT FK_RecipeCategories_Recipe FOREIGN KEY (RecipeId) REFERENCES dbo.Recipes(Id) ON DELETE CASCADE
);
CREATE TABLE dbo.FlowSteps (
    Id uniqueidentifier NOT NULL CONSTRAINT PK_FlowSteps PRIMARY KEY,
    RecipeId uniqueidentifier NOT NULL,
    BranchOf uniqueidentifier NULL,
    SortOrder int NOT NULL,
    Kind nvarchar(20) NOT NULL,
    Label nvarchar(500) NOT NULL,
    ReferenceRecipeId uniqueidentifier NULL,
    ReferenceUrl nvarchar(2048) NULL,
    CONSTRAINT CK_FlowSteps_Kind CHECK (Kind IN ('process', 'input', 'condition')),
    CONSTRAINT FK_FlowSteps_Recipe FOREIGN KEY (RecipeId) REFERENCES dbo.Recipes(Id) ON DELETE CASCADE,
    CONSTRAINT FK_FlowSteps_Branch FOREIGN KEY (BranchOf) REFERENCES dbo.FlowSteps(Id),
    CONSTRAINT FK_FlowSteps_ReferenceRecipe FOREIGN KEY (ReferenceRecipeId) REFERENCES dbo.Recipes(Id)
);
CREATE INDEX IX_FlowSteps_Recipe_Branch_Order ON dbo.FlowSteps(RecipeId, BranchOf, SortOrder);
CREATE INDEX IX_Recipes_Title ON dbo.Recipes(Title);
CREATE TABLE dbo.RecipeAttachments (
    Id uniqueidentifier NOT NULL CONSTRAINT PK_RecipeAttachments PRIMARY KEY,
    RecipeId uniqueidentifier NOT NULL,
    Kind nvarchar(20) NOT NULL,
    FileName nvarchar(255) NOT NULL,
    ContentType nvarchar(100) NOT NULL,
    Content varbinary(max) NOT NULL,
    CONSTRAINT CK_RecipeAttachments_Kind CHECK (Kind IN ('cover', 'notes', 'screen')),
    CONSTRAINT FK_RecipeAttachments_Recipe FOREIGN KEY (RecipeId) REFERENCES dbo.Recipes(Id) ON DELETE CASCADE
);
COMMIT TRANSACTION;
