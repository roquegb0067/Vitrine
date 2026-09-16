mod db; // Declara o arquivo db.rs como módulo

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



#[derive(Serialize)]
struct RetornoVideos{
    id: i32,
    id_video: String,
    classe_video: String,
    titulo_video: String,
}
#[derive(Deserialize, Debug)]
struct YouTubeResponse {
    items: Vec<YouTubeItem>,
}

#[derive(Deserialize, Debug)]
struct YouTubeItem {
    id: VideoId,
    snippet: Snippet,
}

#[derive(Deserialize, Debug)]
struct VideoId {
    #[serde(rename = "videoId")]
    video_id: Option<String>, // Pode ser None se o resultado for um canal/playlist
}

#[derive(Deserialize, Debug)]
struct Snippet {
    title: String,
}
//pesquisa youtube
#[derive(Deserialize, Serialize, Debug)]
struct PesquisaUsuario {
    pergunta: String,
}

async fn tratar_pesquisa_usuario(
    Json(payload): Json<PesquisaUsuario>
) -> Json<Vec<RetornoVideos>> {

    let lista = conectar_yt(payload)
        .await
        .unwrap_or_default();

    Json(lista)
}
async fn conectar_yt(pesquisa_usuario: PesquisaUsuario) -> Result<Vec<RetornoVideos>, Box<dyn std::error::Error>> {

    let key_youtube = env::var("YOUTUBE_API_KEY").unwrap_or_default();
    let termo_pesquisa = pesquisa_usuario.pergunta; 
    
    let url = "https://www.googleapis.com/youtube/v3/search";
    
    let params = [
        ("part", "snippet"),
        ("q", &termo_pesquisa),
        ("type", "video"),
        ("maxResults", "5"),
        ("key", &key_youtube),
    ];

    // 3. Criando o cliente HTTP e fazendo a requisição GET
    let client = reqwest::Client::new();
    let response = client
        .get(url)
        .query(&params)
        .send()
        .await?;
    
    //cria a lista de videos que vão ser enviados para o front
    let mut lista_videos = Vec::new();
    // 4. Verificando o status e tratando a resposta
    if response.status().is_success() {
        let dados: YouTubeResponse = response.json().await?;
        let mut contador_id = 1;
        for item in dados.items {
            if let Some(id) = item.id.video_id {
                lista_videos.push(RetornoVideos {
                    id: contador_id,
                    id_video: id,
                    titulo_video: item.snippet.title,
                    classe_video: termo_pesquisa.to_string(),
                });
                contador_id += 1;
            }
        }
    } else {
        println!("Erro na requisição: {}", response.status());
         println!("{}", response.text().await?);
    }

    Ok(lista_videos)
}
async fn tratar_categorias(){
    println!("não tem nada nessa função kkk");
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
        .route("/api/categorias", get(tratar_categorias))
        .route("/api/videoSearch", post(tratar_pesquisa_usuario))
        .route("/api/produtos", post(db::criar_produto))
        .nest_service("/", ServeDir::new("."))
        .layer(cors)
        .with_state(pool);

    println!("Servidor rodando em http://127.0.0.1:3000");

    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000")
        .await
        .unwrap();

    axum::serve(listener, app).await.unwrap();
}