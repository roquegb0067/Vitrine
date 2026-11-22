let container_videos = document.getElementById(
  'container_principal_videos'
);

let inputPesquisaYt = document.getElementById(
  'inputPesquisaYt'
);
const sidebar = document.getElementById('sidebarMenu');

async function BuscarProdutos() {
  if (!inputPesquisaYt.value.trim()) return;
  
  try {
    const resposta = await fetch("/api/produtos");
    const produtos = await resposta.json();
    console.log(produtos);
    
    // Limpa os cards anteriores
    container_videos.innerHTML = "";
    
    // Renderiza cada card de forma segura
    produtos.forEach(produto => {
      montar_cards(produto);
    });
    
  } catch (erro) {
    console.error('Erro ao pesquisar produtos:', erro);
  }
}

function montar_cards(produto) {
  const caminhoBackend = "/static/imagens/"; 
  const urlThumbnail = produto.imagem_nome 
    ? `${caminhoBackend}${produto.imagem_nome}` 
    : "https://via.placeholder.com/300x180?text=Sem+Imagem";

  // Cria o elemento principal do card
  const card = document.createElement('div');
  card.className = 'video-card';
  
  card.innerHTML = `
    <div class="video-header"></div>
    <img src="${urlThumbnail}" alt="${produto.nome}" class="thumb-img" />
    <h3 class="video-title">${produto.nome}</h3>
    <div class="video-footer">
      <span class="price">R$ ${produto.valor}</span>
    </div>
  `;

  // Adiciona o evento de clique via JS (evita problemas com quebras de linha/aspas na descrição)
  card.addEventListener('click', () => {
    abrirPlayer(
      produto.id,
      produto.nome,
      produto.descricao,
      produto.valor,
      produto.estoque,
      produto.telefone,
      urlThumbnail
    );
  });
  
  container_videos.appendChild(card);
}

// Manipulação do Modal e Fechamento
const modalVideo = document.getElementById('modal-video');
const containerPlayer = document.getElementById('container-player');
const btnFecharVideo = document.getElementById('btn-fechar-video');

if (btnFecharVideo && modalVideo) {
  btnFecharVideo.addEventListener('click', () => { 
    modalVideo.close(); 
  });
}

function abrirPlayer(id, nome, descricao, valor, estoque, telefone, urlThumbnail) {
  if (!modalVideo || !containerPlayer) return;

  const telefoneLimpo = telefone ? telefone.replace(/\D/g, '') : '';
  const mensagem = encodeURIComponent(`Olá! Tenho interesse no produto: ${nome} (R$ ${valor}).`);
  const linkWhatsapp = `https://wa.me/+55${telefoneLimpo}?text=${mensagem}`;

  // Formata o texto para manter quebras de linha se existirem na descrição
  const descricaoFormatada = (descricao || '').replace(/\n/g, '<br>');

  containerPlayer.innerHTML = `
    <div class="modal-detalhes-produto" style="display: flex; flex-direction: column; min-height: 100%; padding-bottom: 70px;">
      
      <img 
        src="${urlThumbnail}" 
        alt="${nome}" 
        style="width: 100%; max-height: 350px; object-fit: cover; border-radius: 8px;"
      />

      <div style="padding: 16px 0; display: line;" class="textDadosProdutos">
        <h2 style="margin-top: 0;">${nome}</h2>
        <p class="price">R$ ${valor}</p>
        <br />
        <p style="margin-top: 16px; line-height: 1.5; color: white;">
          ${descricaoFormatada}
        </p>
      </div>

      <div class="rodape-whatsapp-fixo">
        <a 
          href="${linkWhatsapp}" 
          target="_blank" 
          rel="noopener noreferrer"
        >
          Falar no WhatsApp
        </a>
      </div>

    </div>
  `;

  // Abre o modal de forma modal
  modalVideo.showModal();
}



async function categoriasDB(categoria) {
  openMenu();
  
  try {
    // const dadosCategoriasGet = await fetch(`/api/categorias?tipo=${categoriasBuscadas}`);
    const dadosCategoriasGet = await fetch('/api/categorias');
    
    // 1. Tratamento de erro HTTP
    if (!dadosCategoriasGet.ok) {
      throw new Error(`HTTP error! Status: ${dadosCategoriasGet.status}`);
    }
    
    // 2. Converte a resposta em Array/Lista vinda do Rust
    const objetoCategoriasGet = await dadosCategoriasGet.json();
    
    // 3. Chama a função openclass passando a lista completa que veio da API
    openclass(objetoCategoriasGet);
    
    return objetoCategoriasGet;
    
  } catch (error) {
    console.error('Erro ao buscar dados:', error);
  }
}

function openclass(objetoCategoriasGet) {
  // Garantir que classList é uma lista válida antes de iterar
  if (!Array.isArray(objetoCategoriasGet)) return;
  
  objetoCategoriasGet.forEach(item => {
    const { dados_menu, nomes_categorias } = item;
    
    // Se nomes_categorias existir, cria os botões*/
    if (nomes_categorias) {
      criar(dados_menu, nomes_categorias);
    }
  });
}
/*
function criar(dados_menu, nomes_categorias) {
  if (!sidebar) return;
  console.log(categoria)
  // 1. Limpa o menu antes de criar os novos botões
  sidebar.innerHTML = `<h1>${categoria}</h1><hr />`;
  
  // 2. Passa por cada nome da categoria
  nomes_categorias.forEach((nomecategoriaReturn) => {
    // 3. Cria o elemento de botão na memória
    const botao = document.createElement('button');
    
    // 4. Configura as propriedades do botão
    botao.type = 'button'; // Alterado para 'button' para não recarregar páginas
    botao.textContent = nomecategoriaReturn;
    
    // 5. Adiciona o botão diretamente dentro da sidebar
    sidebar.appendChild(botao);
  });
}

// Inicialização da sidebar e controle do menu


// Função assíncrona para abrir e buscar a categoria do menu

async function CategoriaMenu(categoria) {
    await categoriasDB(categoria);
  return categoria;
}

function openMenu() {
  sidebar.classList.add('active');
}

// Função para fechar o menu
function closeMenu() {
  sidebar.classList.remove('active');
}
// Lógica para detecção de deslize / swipe na tela
let xInicial = 0;
let yInicial = 0;
const limiteMinimo = 50; // Distância mínima em pixels

document.addEventListener('touchstart', (e) => {
  xInicial = e.touches[0].clientX;
  yInicial = e.touches[0].clientY;
}, false);

document.addEventListener('touchend', (e) => {
  if (!xInicial || !yInicial) return;
  
  let xFinal = e.changedTouches[0].clientX;
  let yFinal = e.changedTouches[0].clientY;
  
  let diferencaX = xInicial - xFinal;
  let diferencaY = yInicial - yFinal;
  
  if (Math.abs(diferencaX) > Math.abs(diferencaY)) {
    if (diferencaX > limiteMinimo) {
      closeMenu();
    }
  }
  
  xInicial = 0;
  yInicial = 0;
}, false);*/