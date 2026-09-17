mod db;
use axum::{
    routing::{get, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};
use sqlx::sqlite::SqlitePool;
use std::env; // Removido SocketAddr que não estava sendo usado
use tower_http::{
    cors::{Any, CorsLayer},
    services::ServeDir, // Mantido apenas uma importação de ServeDir
};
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
async fn listar_produtos() -> Json<Vec<db::Produto>> {
    let produtos = db::buscar_produtos().unwrap();

    Json(produtos)
}
#[tokio::main]
async fn main() {
    // Carrega as variáveis do arquivo .env antes de conectar ao BD
    dotenvy::dotenv().ok();

    let pool = SqlitePool::connect("sqlite://produtos.db?mode=rwc")
        .await
        .expect("Falha ao conectar no banco de dados SQLite");

    // Inicializa a tabela através do módulo db
    db::inicializar_tabelas(&pool).await;

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    // Monta a aplicação com as rotas e arquivos estáticos (sem o ponto e vírgula no meio)
    let app = Router::new()
        .route("/api/videoSearch", post(tratar_pesquisa_usuario))
        .route("/api/produtos", post(db::criar_produto))
        .route("/api/produtos", get(listar_produtos))
        .nest_service("/", ServeDir::new("."))
        .layer(cors)
        .with_state(pool);

    println!("Servidor rodando em http://127.0.0.1:3000");

    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000")
        .await
        .unwrap();

    axum::serve(listener, app).await.unwrap();
}