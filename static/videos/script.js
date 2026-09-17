let container_videos = document.getElementById(
  'container_principal_videos'
);

let inputPesquisaYt = document.getElementById(
  'inputPesquisaYt'
);
const sidebar = document.getElementById('sidebarMenu');

async function PesquisaYouTube() {
  
  if (!inputPesquisaYt.value.trim()) return;
  
  
  const dados = {
    pergunta: inputPesquisaYt.value
  };
  
  
  try {
    
    const resposta = await fetch("/api/produtos");
    const produtos =
      await resposta.json();
    console.log(produtos);
    container_videos.innerHTML = "";
    
    
    produtos.forEach(produtos => {
      
      const {
        id,
        nome,
        descricao,
        valor,
        estoque,
        telefone,
        imagem_nome,
        criado_em,
      } = produtos;
      
      montar_cards(
        id,
        nome,
        descricao,
        valor,
        estoque,
        telefone,
        imagem_nome,
        criado_em,
      );
      
    });
    
  } catch (erro) {
    
    console.error(
      'Erro ao pesquisar vídeos:',
      erro
    );
  }
}

function montar_cards(
    id,
    nome,
    descricao,
    valor,
    estoque,
    telefone,
    imagem_nome,
    criado_em
) {
  
  // 1. Defina a URL base onde suas imagens ficam salvas no servidor Backend
  const caminhoBackend = "https://seuservidor.com/uploads/"; 
  
  // 2. Garanta uma imagem padrão (fallback) caso o item não tenha imagem cadastrada
  /*const urlThumbnail = imagem_nome 
    ? `${caminhoBackend}${imagem_nome}` 
    : "https://via.placeholder.com/300x180?text=Sem+Imagem";*/
    
    const urlThumbnail = '/static/uploads/meme1.jpg'

  let card_video = `
  
  <div class="video-card">

    <div class="video-header">

      <span class="video-class">
        Estoque: ${estoque}
      </span>

      <button
        type="button"
        class="more-options"
      >
        ⋮
      </button>

    </div>

    <img
      src="${urlThumbnail}"
      alt="${nome}"
      class="thumb-img"
    />

    <h3 class="video-title">
      ${nome}
    </h3>

    <p class="video-description">
      ${descricao}
    </p>

    <div class="video-footer">
      <span class="price">R$ ${valor}</span>
    </div>

    <p style="display: none;">
      ${id}
    </p>

  </div>
  
  `;
  
  container_videos.innerHTML += card_video;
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
  if (categoria === 'classes' || categoria === 'interesses' || categoria === 'mais') {
    await categoriasDB(categoria);
  }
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
}, false);