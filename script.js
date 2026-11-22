let container_videos = document.getElementById('container_principal_videos');
let inputPesquisaYt = document.getElementById('inputPesquisaYt');
const sidebar = document.getElementById('sidebarMenu');

// ================= 1. CARREGAR E PESQUISAR PRODUTOS =================
// Carrega os produtos automaticamente assim que a página abre
window.addEventListener('DOMContentLoaded', () => {
  carregarTodosProdutos();
  iniciarCarrossel();
});

async function carregarTodosProdutos() {
  try {
    const resposta = await fetch("/api/produtos");
    const produtos = await resposta.json();
    renderizarListaProdutos(produtos);
  } catch (erro) {
    console.error('Erro ao carregar produtos:', erro);
  }
}

async function BuscarProdutos() {
  const termo = inputPesquisaYt.value.trim().toLowerCase();
  
  // Se limpar a pesquisa, volta a mostrar todos
  if (!termo) {
    carregarTodosProdutos();
    return;
  }

  try {
    const resposta = await fetch("/api/produtos");
    const produtos = await resposta.json();
    
    // Filtra no front caso sua rota /api/produtos retorne tudo
    const filtrados = produtos.filter(p => 
      p.nome.toLowerCase().includes(termo) || 
      (p.descricao && p.descricao.toLowerCase().includes(termo))
    );

    renderizarListaProdutos(filtrados);
  } catch (erro) {
    console.error('Erro ao pesquisar produtos:', erro);
  }
}

function renderizarListaProdutos(produtos) {
  container_videos.innerHTML = "";
  if (!produtos || produtos.length === 0) {
    container_videos.innerHTML = `<p style="color:#8d8d99;">Nenhum produto encontrado.</p>`;
    return;
  }
  produtos.forEach(produto => montar_cards(produto));
}

function montar_cards(produto) {
  const caminhoBackend = "/static/imagens/"; 
  const urlThumbnail = produto.imagem_nome 
    ? `${caminhoBackend}${produto.imagem_nome}` 
    : "https://via.placeholder.com/400x225/202024/7c7c8a?text=Sem+Imagem";

  const card = document.createElement('div');
  card.className = 'video-card';
  
  card.innerHTML = `
    <div>
      <img src="${urlThumbnail}" alt="${produto.nome}" class="thumb-img" />
      <h3 class="video-title">${produto.nome}</h3>
    </div>
    <div class="video-footer">
      <span class="price">R$ ${produto.valor}</span>
    </div>
  `;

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

// ================= 2. MODAL DE DETALHES (SEU CÓDIGO) =================
const modalVideo = document.getElementById('modal-video');
const containerPlayer = document.getElementById('container-player');
const btnFecharVideo = document.getElementById('btn-fechar-video');

if (btnFecharVideo && modalVideo) {
  btnFecharVideo.addEventListener('click', () => modalVideo.close());
}

function abrirPlayer(id, nome, descricao, valor, estoque, telefone, urlThumbnail) {
  if (!modalVideo || !containerPlayer) return;

  const telefoneLimpo = telefone ? telefone.replace(/\D/g, '') : '';
  const mensagem = encodeURIComponent(`Olá! Tenho interesse no produto: ${nome} (R$ ${valor}).`);
  const linkWhatsapp = `https://wa.me/+55${telefoneLimpo}?text=${mensagem}`;
  const descricaoFormatada = (descricao || '').replace(/\n/g, '<br>');

  containerPlayer.innerHTML = `
    <div class="modal-detalhes-produto">
      <img 
        src="${urlThumbnail}" 
        alt="${nome}" 
        style="width: 100%; aspect-ratio: 16/9; max-height: 300px; object-fit: cover; border-radius: 8px; margin-top: 10px;"
      />
      <div class="textDadosProdutos">
        <h2>${nome}</h2>
        <p class="price">R$ ${valor}</p>
        <p style="margin-top: 12px; line-height: 1.5; color: #e1e1e6;">
          ${descricaoFormatada}
        </p>
      </div>
      <div class="rodape-whatsapp-fixo">
        <a href="${linkWhatsapp}" target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
      </div>
    </div>
  `;

  modalVideo.showModal();
}

// ================= 3. SIDEBAR E CATEGORIAS =================
function openMenu() {
  sidebar.classList.add('active');
}

function closeMenu() {
  sidebar.classList.remove('active');
}

async function categoriasDB() {
  openMenu();
  const listaSidebar = document.getElementById('listaCategoriasSidebar');
  
  try {
    const dadosCategoriasGet = await fetch('/api/categorias');
    if (!dadosCategoriasGet.ok) throw new Error(`HTTP error! Status: ${dadosCategoriasGet.status}`);
    
    const objetoCategoriasGet = await dadosCategoriasGet.json();
    listaSidebar.innerHTML = ""; // Limpa antes de preencher

    if (Array.isArray(objetoCategoriasGet)) {
      objetoCategoriasGet.forEach(item => {
        if (item.nomes_categorias) {
          item.nomes_categorias.forEach(nomeCat => {
            const botao = document.createElement('button');
            botao.type = 'button';
            botao.textContent = nomeCat;
            botao.onclick = () => {
              inputPesquisaYt.value = nomeCat;
              BuscarProdutos();
              closeMenu();
            };
            listaSidebar.appendChild(botao);
          });
        }
      });
    }
  } catch (error) {
    console.error('Erro ao buscar categorias:', error);
  }
}

// Swipe para fechar sidebar no mobile
let xInicial = 0;
document.addEventListener('touchstart', e => { xInicial = e.touches[0].clientX; }, false);
document.addEventListener('touchend', e => {
  if (xInicial - e.changedTouches[0].clientX > 50) closeMenu();
  xInicial = 0;
}, false);

// ================= 4. CARROSSEL =================
let slideAtual = 0;
function iniciarCarrossel() {
  const slides = document.querySelectorAll('.carousel-slide');
  const dotsContainer = document.getElementById('carouselDots');
  
  slides.forEach((_, idx) => {
    const dot = document.createElement('span');
    dot.className = idx === 0 ? 'dot active' : 'dot';
    dot.onclick = () => irParaSlide(idx);
    dotsContainer.appendChild(dot);
  });

  setInterval(() => moverCarrossel(1), 5000); // Passa sozinho a cada 5s
}

function moverCarrossel(direcao) {
  const slides = document.querySelectorAll('.carousel-slide');
  slideAtual = (slideAtual + direcao + slides.length) % slides.length;
  irParaSlide(slideAtual);
}

function irParaSlide(index) {
  slideAtual = index;
  const track = document.getElementById('carouselTrack');
  const dots = document.querySelectorAll('.dot');
  track.style.transform = `translateX(-${index * 100}%)`;
  dots.forEach((d, i) => d.classList.toggle('active', i === index));
}

// ================= 5. CADASTRO DE PRODUTO E PERFIL =================
const modalCadastro = document.getElementById('modal-cadastro');

function abrirModalCadastro() {
  modalCadastro.showModal();
}

function fecharModalCadastro() {
  modalCadastro.close();
}

async function salvarProduto(event) {
  event.preventDefault();
  const formData = new FormData(event.target);

  try {
    const resposta = await fetch('/api/produtos', {
      method: 'POST',
      body: formData // Envia texto + arquivo de imagem (multipart/form-data) para o Rust
    });

    if (resposta.ok) {
      fecharModalCadastro();
      event.target.reset();
      carregarTodosProdutos(); // Atualiza o feed na hora
    } else {
      alert('Erro ao cadastrar produto.');
    }
  } catch (erro) {
    console.error('Erro no envio:', erro);
  }
}

function abrirPerfil() {
  // Você pode redirecionar para /perfil ou abrir um modal de login/usuário
  window.location.href = "/perfil";
}
