// Atualiza o texto do nome do arquivo selecionado
function updateFileName(input) {
    const fileNameSpan = document.getElementById('file-name');
    if (input.files && input.files.length > 0) {
        fileNameSpan.textContent = input.files[0].name;
    } else {
        fileNameSpan.textContent = 'Nenhum arquivo escolhido';
    }
}

// Função chamada pelo 'onclick' do botão no HTML
async function enviarProduto(event) {
    // Evita o recarregamento padrão do formulário se for um botão dentro de <form>
    if (event) event.preventDefault();

    const fileInput = document.getElementById('file-upload');
    const produto = document.getElementById('produto').value;
    const descricao = document.getElementById('descricao').value;
    const valor = parseFloat(document.getElementById('valor').value.replace(',', '.')) || 0;
    const estoque = parseInt(document.getElementById('estoque').value, 10) || 0;
    const telefone = document.getElementById('telefone').value;

    // Trata as informações da imagem
    let imagemInfo = null;
    if (fileInput && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        imagemInfo = {
            nome: file.name,
            tamanhoBytes: file.size,
            tipo: file.type
        };
    }

    // Estrutura o objeto exato esperado pelo ProdutoPayload da API Rust
    const dadosFormulario = {
        produto: produto,
        descricao: descricao || null,
        valor: valor,
        estoque: estoque,
        telefone: telefone || null,
        imagem: imagemInfo
    };

    try {
        const response = await fetch('/api/produtos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dadosFormulario)
        });

        if (!response.ok) {
            const erroTexto = await response.text();
            throw new Error(erroTexto || 'Erro ao processar requisição');
            alert('deu erro nessa merda')
        }

        const data = await response.json();
        alert(`${data.mensagem} ID registrado: ${data.id}`);

        // Opcional: Limpa o formulário após o sucesso
        document.getElementById('form-cadastro')?.reset();
        document.getElementById('file-name').textContent = 'Nenhum arquivo escolhido';

    } catch (error) {
        alert('Erro ao salvar no banco:', error);
        alert(` caiu no catch Erro ao salvar produto: ${error.message}`);
    }
}
