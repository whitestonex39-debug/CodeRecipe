-- Execute in the CodeRecipe database after creating it.
CREATE TABLE dbo.RecipeDocuments (
    Id uniqueidentifier NOT NULL CONSTRAINT PK_RecipeDocuments PRIMARY KEY,
    Payload nvarchar(max) NOT NULL,
    CreatedAt datetime2 NOT NULL CONSTRAINT DF_RecipeDocuments_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt datetime2 NOT NULL CONSTRAINT DF_RecipeDocuments_UpdatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_RecipeDocuments_Payload CHECK (ISJSON(Payload) = 1)
);
