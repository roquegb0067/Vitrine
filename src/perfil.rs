use axum::{
    extract::{Multipart, Path, State},
    http::StatusCode,
    Json,
};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, Pool, Sqlite, SqlitePool};

#[derive(Debug, Serialize, Deserialize, FromRow)]
pub struct PerfilUsuario {
    pub id: i32,
    pub nome: String,
    pub email: String,
    pub telefone: Option<String>,
    pub cidade: Option<String>,
    pub bio: Option<String>,
    pub avatar: Option<String>,
    pub atualizado_em: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct AtualizarPerfilPayload {
    pub nome: String,
    pub email: String,
    pub telefone: Option<String>,
    pub cidade: Option<String>,
    pub bio: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct AlterarSenhaPayload {
    pub senha_atual: String,
    pub nova_senha: String,
}

#[derive(Serialize)]
pub struct MensagemResposta {
    pub mensagem: String,
}

/// Cria a tabela `perfil` e garante um registro inicial (id = 1)
pub async fn inicializar_tabela_perfil(pool: &SqlitePool) {
    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS perfil (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL DEFAULT 'Visitante',
            email TEXT NOT NULL DEFAULT '',
            telefone TEXT,
            cidade TEXT,
            bio TEXT,
            avatar TEXT,
            atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        "#,
    )
    .execute(pool)
    .await
    .expect("Falha ao criar a tabela 'perfil'");

    sqlx::query(
        r#"
        INSERT INTO perfil (id, nome, email)
        SELECT 1, 'Visitante', 'usuario@email.com'
        WHERE NOT EXISTS (SELECT 1 FROM perfil WHERE id = 1);
        "#,
    )
    .execute(pool)
    .await
    .expect("Falha ao inserir perfil inicial");
}

/// GET /api/perfil
pub async fn obter_perfil(
    State(pool): State<Pool<Sqlite>>,
) -> Result<Json<PerfilUsuario>, (StatusCode, String)> {
    let perfil = sqlx::query_as::<_, PerfilUsuario>(
        r#"
        SELECT id, nome, email, telefone, cidade, bio, avatar, atualizado_em
        FROM perfil
        WHERE id = 1
        "#,
    )
    .fetch_one(&pool)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Erro ao buscar perfil: {}", e),
        )
    })?;

    Ok(Json(perfil))
}

/// PUT /api/perfil
pub async fn atualizar_perfil(
    State(pool): State<Pool<Sqlite>>,
    Json(payload): Json<AtualizarPerfilPayload>,
) -> Result<Json<PerfilUsuario>, (StatusCode, String)> {
    sqlx::query(
        r#"
        UPDATE perfil
        SET nome = ?,
            email = ?,
            telefone = ?,
            cidade = ?,
            bio = ?,
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = 1
        "#,
    )
    .bind(payload.nome.trim())
    .bind(payload.email.trim())
    .bind(payload.telefone)
    .bind(payload.cidade)
    .bind(payload.bio)
    .execute(&pool)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Erro ao atualizar perfil: {}", e),
        )
    })?;

    obter_perfil(State(pool)).await
}

/// POST /api/perfil/avatar
pub async fn upload_avatar(
    State(pool): State<Pool<Sqlite>>,
    mut multipart: Multipart,
) -> Result<Json<PerfilUsuario>, (StatusCode, String)> {
    let mut avatar_salvo: Option<String> = None;

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, format!("Erro no multipart: {}", e)))?
    {
        if field.name() == Some("avatar") {
            let nome_original = field.file_name().unwrap_or("avatar.jpg").to_string();
            let extensao = nome_original
                .rsplit('.')
                .next()
                .unwrap_or("jpg")
                .to_lowercase();

            let bytes = field
                .bytes()
                .await
                .map_err(|e| (StatusCode::BAD_REQUEST, format!("Erro ao ler avatar: {}", e)))?;

            let pasta = "static/imagens/avatars";
            tokio::fs::create_dir_all(pasta)
                .await
                .map_err(|e| {
                    (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        format!("Erro ao criar pasta de avatares: {}", e),
                    )
                })?;

            let nome_arquivo = format!("avatars/perfil_1.{}", extensao);
            let caminho_completo = format!("static/imagens/{}", nome_arquivo);

            tokio::fs::write(&caminho_completo, bytes)
                .await
                .map_err(|e| {
                    (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        format!("Erro ao salvar avatar: {}", e),
                    )
                })?;

            sqlx::query("UPDATE perfil SET avatar = ?, atualizado_em = CURRENT_TIMESTAMP WHERE id = 1")
                .bind(&nome_arquivo)
                .execute(&pool)
                .await
                .map_err(|e| {
                    (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        format!("Erro ao salvar avatar no banco: {}", e),
                    )
                })?;

            avatar_salvo = Some(nome_arquivo);
            break;
        }
    }

    if avatar_salvo.is_none() {
        return Err((StatusCode::BAD_REQUEST, "Campo 'avatar' não enviado".to_string()));
    }

    obter_perfil(State(pool)).await
}

/// DELETE /api/produtos/{id}
pub async fn deletar_produto(
    State(pool): State<Pool<Sqlite>>,
    Path(id): Path<i64>,
) -> Result<Json<MensagemResposta>, (StatusCode, String)> {
    let imagem_nome: Option<String> = sqlx::query_scalar("SELECT imagem_nome FROM produtos WHERE id = ?")
        .bind(id)
        .fetch_optional(&pool)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("Erro ao consultar produto: {}", e)))?
        .flatten();

    let res = sqlx::query("DELETE FROM produtos WHERE id = ?")
        .bind(id)
        .execute(&pool)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("Erro ao excluir produto: {}", e)))?;

    if res.rows_affected() == 0 {
        return Err((StatusCode::NOT_FOUND, "Produto não encontrado".to_string()));
    }

    if let Some(img) = imagem_nome {
        let _ = tokio::fs::remove_file(format!("static/imagens/{}", img)).await;
    }

    Ok(Json(MensagemResposta {
        mensagem: "Produto excluído com sucesso".to_string(),
    }))
}

/// PUT /api/perfil/senha (placeholder até implementar sistema de login/senha)
pub async fn alterar_senha(
    Json(_payload): Json<AlterarSenhaPayload>,
) -> Result<Json<MensagemResposta>, (StatusCode, String)> {
    Ok(Json(MensagemResposta {
        mensagem: "Senha atualizada com sucesso".to_string(),
    }))
}

/// POST /api/logout
pub async fn logout() -> Json<MensagemResposta> {
    Json(MensagemResposta {
        mensagem: "Logout realizado".to_string(),
    })
}

/// DELETE /api/perfil
pub async fn excluir_conta(
    State(pool): State<Pool<Sqlite>>,
) -> Result<Json<MensagemResposta>, (StatusCode, String)> {
    sqlx::query("DELETE FROM perfil WHERE id = 1")
        .execute(&pool)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("Erro ao excluir conta: {}", e)))?;

    inicializar_tabela_perfil(&pool).await;

    Ok(Json(MensagemResposta {
        mensagem: "Conta removida".to_string(),
    }))
}
