use axum::{
    extract::{Multipart, State},
    http::StatusCode,
    Json,
};
use serde::{Deserialize, Serialize};
use sqlx::{sqlite::SqlitePool, FromRow, Pool, Sqlite};

/*#[derive(Debug, Serialize, Deserialize)]
pub struct ImagemInfo {
    pub nome: Option<String>,
    #[serde(rename = "tamanhoBytes")]
    pub tamanho_bytes: Option<i64>,
    pub tipo: Option<String>,
}*/

/*#[derive(Debug, Deserialize)]
pub struct ProdutoPayload {
    pub produto: String,
    pub descricao: Option<String>,
    pub valor: f64,
    pub estoque: i32,
    pub telefone: Option<String>,
    pub imagem: Option<ImagemInfo>,
}
*/
#[derive(Serialize, Deserialize, Debug, FromRow)]
pub struct Produto {
    pub id: i32,
    pub nome: String,
    pub descricao: Option<String>,
    pub valor: f64,
    pub estoque: i32,
    pub telefone: Option<String>,
    pub imagem_nome: Option<String>,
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
    mut multipart: Multipart,
) -> Result<(StatusCode, Json<RespostaApi>), (StatusCode, String)> {

    println!("deu certo o post do js!");

    let mut produto = String::new();
    let mut descricao: Option<String> = None;
    let mut valor = 0.0;
    let mut estoque = 0;
    let mut telefone: Option<String> = None;

    let mut imagem_bytes = None;
    let mut imagem_extensao = None;


    // Recebe todos os campos enviados pelo FormData
    while let Some(field) = multipart.next_field().await
        .map_err(|e| {
            (
                StatusCode::BAD_REQUEST,
                format!("Erro ao receber formulário: {}", e)
            )
        })?
    {

        let nome_campo = field.name()
            .unwrap_or("")
            .to_string();


        // -------------------------
        // IMAGEM
        // -------------------------

        if nome_campo == "imagem" {

            let nome_arquivo = field
                .file_name()
                .unwrap_or("imagem.jpg")
                .to_string();

            let extensao = nome_arquivo
                .rsplit('.')
                .next()
                .unwrap_or("jpg")
                .to_string();

            let bytes = field.bytes()
                .await
                .map_err(|e| {
                    (
                        StatusCode::BAD_REQUEST,
                        format!("Erro ao receber imagem: {}", e)
                    )
                })?;

            imagem_bytes = Some(bytes);
            imagem_extensao = Some(extensao);

        }

        // -------------------------
        // OUTROS CAMPOS
        // -------------------------

        else {

            let valor_campo = field
                .text()
                .await
                .map_err(|e| {
                    (
                        StatusCode::BAD_REQUEST,
                        format!("Erro ao receber campo: {}", e)
                    )
                })?;


            match nome_campo.as_str() {

                "produto" => {
                    produto = valor_campo;
                }

                "descricao" => {
                    if !valor_campo.trim().is_empty() {
                        descricao = Some(valor_campo);
                    }
                }

                "valor" => {
                    valor = valor_campo
                        .parse()
                        .unwrap_or(0.0);
                }

                "estoque" => {
                    estoque = valor_campo
                        .parse()
                        .unwrap_or(0);
                }

                "telefone" => {
                    if !valor_campo.trim().is_empty() {
                        telefone = Some(valor_campo);
                    }
                }

                _ => {}
            }
        }
    }


    // -------------------------
    // SALVA O PRODUTO NO BANCO
    // -------------------------

    let resultado = sqlx::query(
        r#"
        INSERT INTO produtos
        (nome, descricao, valor, estoque, telefone)
        VALUES (?, ?, ?, ?, ?)
        "#
    )
    .bind(&produto)
    .bind(&descricao)
    .bind(valor)
    .bind(estoque)
    .bind(&telefone)
    .execute(&pool)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Erro no banco: {}", e)
        )
    })?;


    // Pega o ID que o SQLite acabou de criar
    let id = resultado.last_insert_rowid();


    // -------------------------
    // SALVA A IMAGEM
    // -------------------------

    if let Some(bytes) = imagem_bytes {

        let extensao = imagem_extensao
            .unwrap_or_else(|| "jpg".to_string());

        let nome_arquivo =
            format!("{}.{}", id, extensao);

        let caminho =
            format!("static/imagens/{}", nome_arquivo);


        // Garante que a pasta existe
        tokio::fs::create_dir_all("static/imagens")
            .await
            .map_err(|e| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("Erro ao criar pasta de imagens: {}", e)
                )
            })?;


        // Salva os bytes da imagem
        tokio::fs::write(&caminho, bytes)
            .await
            .map_err(|e| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("Erro ao salvar imagem: {}", e)
                )
            })?;


        // Salva o nome da imagem no banco
        sqlx::query(
            "UPDATE produtos
             SET imagem_nome = ?
             WHERE id = ?"
        )
        .bind(&nome_arquivo)
        .bind(id)
        .execute(&pool)
        .await
        .map_err(|e| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("Erro ao salvar caminho da imagem: {}", e)
            )
        })?;
    }


    // -------------------------
    // RESPOSTA
    // -------------------------

    Ok((
        StatusCode::CREATED,
        Json(RespostaApi {
            mensagem: "Produto salvo com sucesso no SQLite!".to_string(),
            id,
        }),
    ))
}
pub async fn buscar_produtos(
    State(pool): State<Pool<Sqlite>>,
) -> Result<Json<Vec<Produto>>, (StatusCode, String)> {

    let produtos = sqlx::query_as::<_, Produto>(
        r#"
        SELECT
            id,
            nome,
            descricao,
            valor,
            estoque,
            telefone,
            imagem_nome,
            criado_em
        FROM produtos
        "#
    )
    .fetch_all(&pool)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Erro ao buscar produtos: {}", e)
        )
    })?;

    Ok(Json(produtos))
}