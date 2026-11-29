# CodeRecipe ローカル起動

SQL Server の空のデータベース `CodeRecipe` を用意し、対象データベースで `Api/Database/002_recipe_documents.sql` と `Api/Database/003_folders_repositories.sql` を順に実行します。`001_initial.sql` は別案であり現在のAPIでは使用しません。SQLを既存データベースに実行する際は、事前に対象と同名テーブルがないことを確認してください。

`Api/appsettings.json` の `ConnectionStrings:CodeRecipe` を自分のSQL Serverに合わせます。SQL Server認証のパスワードはファイルに保存せず、環境変数 `ConnectionStrings__CodeRecipe` または .NET User Secrets で指定してください。

API: `cd Api` の後 `dotnet run --launch-profile http`。Client: `cd Client` の後 `npm install` と `npm start`。APIは http://localhost:5053、Clientは http://localhost:4200 を使用します。

IDE起動はAPIとIDEが同じWindows PC上で動くことを前提とし、標準的なインストール先の VS Code または Visual Studio を探します。リポジトリの登録では、ローカルパスをフルパスで入力してください。
