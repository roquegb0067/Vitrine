mod db;
mod perfil;

use axum::{
    routing::{delete, get, post, put},
    Router,
};
use sqlx::sqlite::SqlitePool;
use tower_http::{
    cors::{Any, CorsLayer},
    services::ServeDir,
};

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();

    let pool = SqlitePool::connect("sqlite://produtos.db?mode=rwc")
        .await
        .expect("Falha ao conectar no banco de dados SQLite");

    db::inicializar_tabelas(&pool).await;
    perfil::inicializar_tabela_perfil(&pool).await;

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/api/produtos", get(db::buscar_produtos).post(db::criar_produto))
        .route("/api/produtos/{id}", delete(perfil::deletar_produto))
        .route("/api/perfil", get(perfil::obter_perfil).put(perfil::atualizar_perfil).delete(perfil::excluir_conta))
        .route("/api/perfil/avatar", post(perfil::upload_avatar))
        .route("/api/perfil/senha", put(perfil::alterar_senha))
        .route("/api/logout", post(perfil::logout))
        .route("/api/login", post(autenticar::autenticar_login))
        .nest_service("/", ServeDir::new("."))
        .layer(cors)
        .with_state(pool);

    println!("Servidor rodando em http://127.0.0.1:3000");

    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000")
        .await
        .unwrap();

    axum::serve(listener, app).await.unwrap();
}
