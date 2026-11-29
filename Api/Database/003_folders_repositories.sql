CREATE TABLE dbo.AppFolders (
    Id uniqueidentifier NOT NULL PRIMARY KEY,
    Name nvarchar(200) NOT NULL,
    ParentId uniqueidentifier NULL REFERENCES dbo.AppFolders(Id)
);
CREATE TABLE dbo.RegisteredRepositories (
    Id uniqueidentifier NOT NULL PRIMARY KEY,
    Name nvarchar(200) NOT NULL,
    LocalPath nvarchar(2048) NOT NULL,
    RemoteUrl nvarchar(2048) NULL
);
