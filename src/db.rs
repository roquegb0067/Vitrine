use axum::{extract::State, http::StatusCode, Json};
use serde::{Deserialize, Serialize};
use sqlx::{sqlite::SqlitePool, Pool, Sqlite};

#[derive(Debug, Serialize, Deserialize)]
pub struct ImagemInfo {
    pub nome: Option<String>,
    #[serde(rename = "tamanhoBytes")]
    pub tamanho_bytes: Option<i64>,
    pub tipo: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ProdutoPayload {
    pub produto: String,
    pub descricao: Option<String>,
    pub valor: f64,
    pub estoque: i32,
    pub telefone: Option<String>,
    pub imagem: Option<ImagemInfo>,
}
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Debug)]
pub struct Produto {
    pub id: i32,
    pub nome: String,
    pub descricao: String,
    pub valor: f64,
    pub estoque: i32,
    pub telefone: String,
    pub imagem_nome: String,
    pub criado_em: Option<String>,
}
#[derive(Serialize)]
pub struct RespostaApi {
    pub mensagem: String,
    pub id: i64,
}

// Função auxiliar para inicializar a tabela na subida do servidor
pub async fn inicializar_tabelas(pool: &SqlitePool) {
    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS produtos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            descricao TEXT,
            valor REAL NOT NULL,
            estoque INTEGER NOT NULL,
            telefone TEXT,
            imagem_nome TEXT,
            criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        "#,
    )
    .execute(pool)
    .await
    .expect("Falha ao criar a tabela 'produtos'");
}

// Handler exportado com 'pub'
pub async fn criar_produto(
    State(pool): State<Pool<Sqlite>>,
    Json(payload): Json<ProdutoPayload>,
) -> Result<(StatusCode, Json<RespostaApi>), (StatusCode, String)> {
    println!("deu certo o post do js!");
    let imagem_nome = payload.imagem.and_then(|img| img.nome);

    let resultado = sqlx::query(
        r#"
        INSERT INTO produtos (nome, descricao, valor, estoque, telefone, imagem_nome)
        VALUES (?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&payload.produto)
    .bind(&payload.descricao)
    .bind(payload.valor)
    .bind(payload.estoque)
    .bind(&payload.telefone)
    .bind(&imagem_nome)
    .execute(&pool)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("Erro no banco: {}", e)))?;

    Ok((
        StatusCode::CREATED,
        Json(RespostaApi {
            mensagem: "Produto salvo com sucesso no SQLite!".to_string(),
            id: resultado.last_insert_rowid(),
        }),
    ))
}
pub fn buscar_produtos() -> Result<Vec<Produto>, rusqlite::Error> {
    let conn = rusqlite::Connection::open("produtos.db")?;

    let mut stmt = conn.prepare(
        "SELECT id, nome, descricao, valor, estoque, telefone, imagem_nome, criado_em
         FROM produtos"
    )?;

    let produtos = stmt.query_map([], |row| {
        Ok(Produto {
            id: row.get(0)?,
            nome: row.get(1)?,
            descricao: row.get(2)?,
            valor: row.get(3)?,
            estoque: row.get(4)?,
            telefone: row.get(5)?,
            imagem_nome: row.get(6)?,
            criado_em: row.get(7)?,
        })
    })?;

    produtos.collect()
}