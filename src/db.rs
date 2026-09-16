use axum::{
    extract::State,
    http::StatusCode,
    routing::post,
    Json, Router,
};
use serde::{Deserialize, Serialize};
use sqlx::{sqlite::SqlitePool, Pool, Sqlite};
use std::net::SocketAddr;
use tower_http::cors::{Any, CorsLayer};

// Estrutura correspondente ao objeto "imagem" enviado pelo JS
#[derive(Debug, Serialize, Deserialize)]
pub struct ImagemInfo {
    pub nome: Option<String>,
    #[serde(rename = "tamanhoBytes")]
    pub tamanho_bytes: Option<i64>,
    pub tipo: Option<String>,
}

// Estrutura principal correspondente ao JSON do formulário
#[derive(Debug, Deserialize)]
pub struct ProdutoPayload {
    pub produto: String,
    pub descricao: Option<String>,
    pub valor: f64,
    pub estoque: i32,
    pub telefone: Option<String>,
    pub imagem: Option<ImagemInfo>,
}

// Estrutura de resposta enviada de volta ao Front-End
#[derive(Serialize)]
pub struct RespostaApi {
    pub mensagem: String,
    pub id: i64,
}

#[tokio::main]
async fn main() {
    // 1. Conecta ao SQLite e cria o arquivo de banco 'produtos.db' se não existir
    let pool = SqlitePool::connect("sqlite://produtos.db?mode=rwc")
        .await
        .expect("Falha ao conectar no banco de dados SQLite");

    // 2. Garante a criação da tabela no banco de dados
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
    .execute(&pool)
    .await
    .expect("Falha ao criar a tabela 'produtos'");

    // 3. Configura CORS para aceitar chamadas do HTML/JS no navegador
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    // 4. Define as rotas
    let app = Router::new()
        .route("/api/produtos", post(criar_produto))
        .layer(cors)
        .with_state(pool);

    // 5. Inicia o servidor na porta 3000
    let addr = SocketAddr::from(([127, 0, 0, 1], 3000));
    println!("Servidor rodando em http://{}", addr);

    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

// Função executada quando o POST chega em /api/produtos
async fn criar_produto(
    State(pool): State<Pool<Sqlite>>,
    Json(payload): Json<ProdutoPayload>,
) -> Result<(StatusCode, Json<RespostaApi>), (StatusCode, String)> {

    // Extrai apenas o nome do arquivo se a imagem tiver sido enviada
    let imagem_nome = payload.imagem.and_then(|img| img.nome);

    // Insere os dados informados no SQLite
    let resultado = sqlx::query!(
        r#"
        INSERT INTO produtos (nome, descricao, valor, estoque, telefone, imagem_nome)
        VALUES (?, ?, ?, ?, ?, ?)
        "#,
        payload.produto,
        payload.descricao,
        payload.valor,
        payload.estoque,
        payload.telefone,
        imagem_nome
    )
    .execute(&pool)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("Erro no banco: {}", e)))?;

    // Retorna a confirmação e o ID gerado pelo banco
    let resposta = RespostaApi {
        mensagem: "Produto salvo com sucesso no SQLite!".to_string(),
        id: resultado.last_insert_rowid(),
    };

    Ok((StatusCode::CREATED, Json(resposta)))
}
