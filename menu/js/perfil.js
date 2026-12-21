const TOKEN_KEY = 'vitrine_auth_token';

function getAuthHeaders(extra = {}) {
  const token = sessionStorage.getItem(TOKEN_KEY);
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

window.addEventListener('DOMContentLoaded', () => {
  carregarDadosUsuario();
  carregarMeusProdutos();
});

// ================= 1. ALTERNAR ENTRE ABAS =================
function trocarAba(nomeAba, botaoClicado) {
  document.querySelectorAll('.tab-content').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));

  document.getElementById(`aba-${nomeAba}`).classList.add('active');
  botaoClicado.classList.add('active');
}

// Chame isso no submit do formulário de login
async function loginEBuscarPerfil(identificador, senha) {
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identificador, senha }),
  });

  if (!res.ok) {
    throw new Error('Usuário ou senha inválidos');
  }

  const dados = await res.json();
  // Se o Rust retornar { token, perfil } ou só o perfil, adapte aqui:
  if (dados.token) {
    sessionStorage.setItem(TOKEN_KEY, dados.token);
  }
  return dados.perfil ?? dados;
}

// ================= 2. CARREGAR E SALVAR PERFIL =================
async function carregarDadosUsuario() {
  try {
    const res = await fetch('/api/perfil', {
      headers: getAuthHeaders(),
    });

    if (res.status === 401) {
      document.getElementById('displayNome').textContent = 'Visitante';
      return;
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const user = await res.json();

    document.getElementById('displayNome').textContent = user.nome || 'Usuário';
    document.getElementById('displayEmail').textContent = user.email || '';

    document.getElementById('inputNome').value = user.nome || '';
    document.getElementById('inputEmail').value = user.email || '';
    document.getElementById('inputTelefone').value = user.telefone || '';
    document.getElementById('inputCidade').value = user.cidade || '';
    document.getElementById('inputBio').value = user.bio || '';

    if (user.avatar) {
      document.getElementById('avatarPreview').src = `/static/imagens/${user.avatar}`;
    }
  } catch (err) {
    console.warn('Falha ao carregar perfil:', err);
    document.getElementById('displayNome').textContent = 'Visitante';
  }
}

async function salvarDadosPerfil(event) {
  event.preventDefault();
  const feedback = document.getElementById('msgFeedback');
  const dados = Object.fromEntries(new FormData(event.target).entries());

  try {
    const res = await fetch('/api/perfil', {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(dados),
    });

    if (res.ok) {
      const user = await res.json();
      document.getElementById('displayNome').textContent = user.nome;
      document.getElementById('displayEmail').textContent = user.email;
      feedback.textContent = '✓ Dados salvos com sucesso!';
      setTimeout(() => (feedback.textContent = ''), 3000);
    } else if (res.status === 401) {
      alert('Faça login para atualizar o perfil.');
    } else {
      alert('Erro ao atualizar perfil.');
    }
  } catch (err) {
    console.error('Erro ao salvar perfil:', err);
  }
}

function previewFoto(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('avatarPreview').src = e.target.result;
  };
  reader.readAsDataURL(file);

  const formData = new FormData();
  formData.append('avatar', file);

  fetch('/api/perfil/avatar', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: formData,
  }).catch(err => console.error('Erro ao enviar avatar:', err));
}

// ================= 3. MEUS PRODUTOS =================
async function carregarMeusProdutos() {
  const container = document.getElementById('listaMeusProdutos');
  try {
    const res = await fetch('/api/produtos', { headers: getAuthHeaders() });
    const produtos = await res.json();

    document.getElementById('statProdutos').textContent = produtos.length;
    container.innerHTML = '';

    if (produtos.length === 0) {
      container.innerHTML = '<p style="color:#8d8d99;">Você ainda não publicou nenhum produto.</p>';
      return;
    }

    produtos.forEach(prod => {
      const imgUrl = prod.imagem_nome
        ? `/static/imagens/${prod.imagem_nome}`
        : 'https://via.placeholder.com/400x225/202024/7c7c8a?text=Sem+Imagem';

      const card = document.createElement('div');
      card.className = 'meu-produto-card';
      card.innerHTML = `
        <div>
          <img src="${imgUrl}" alt="${prod.nome}" />
          <h3>${prod.nome}</h3>
          <span class="price">R$ ${prod.valor}</span>
        </div>
        <div class="card-acoes">
          <button type="button" class="btn-excluir" onclick="deletarProduto(${prod.id})">Excluir</button>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error('Erro ao carregar produtos do perfil:', err);
  }
}

async function deletarProduto(id) {
  if (!confirm('Tem certeza que deseja excluir este produto?')) return;

  try {
    const res = await fetch(`/api/produtos/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) carregarMeusProdutos();
    else if (res.status === 401) alert('Não autenticado.');
  } catch (err) {
    console.error('Erro ao excluir produto:', err);
  }
}

// ================= 4. SEGURANÇA E LOGOUT =================
async function alterarSenha(event) {
  event.preventDefault();
  const dados = Object.fromEntries(new FormData(event.target).entries());

  try {
    const res = await fetch('/api/perfil/senha', {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(dados),
    });
    if (res.ok) {
      alert('Senha atualizada com sucesso!');
      event.target.reset();
    } else if (res.status === 401) {
      alert('Faça login novamente.');
    } else {
      alert('Senha atual incorreta.');
    }
  } catch (err) {
    console.error(err);
  }
}

function fazerLogout() {
  fetch('/api/logout', { method: 'POST', headers: getAuthHeaders() }).finally(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    window.location.href = '/';
  });
}

function excluirConta() {
  if (confirm('ATENÇÃO: Isso apagará sua conta permanentemente. Continuar?')) {
    fetch('/api/perfil', { method: 'DELETE', headers: getAuthHeaders() }).finally(() => {
      sessionStorage.removeItem(TOKEN_KEY);
      window.location.href = '/';
    });
  }
}