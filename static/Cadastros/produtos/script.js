async function enviarProduto() {

    const fileInput = document.getElementById('imagem-produto');
    const produto = document.getElementById('nome-produto').value;
    const descricao = document.getElementById('descricao-produto').value;
    const valor = parseFloat(document.getElementById('valor-produto').value.replace(',', '.')) || 0;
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
        document.getElementById('file-name').textContent = 'Nenhum arquivo escolhido';

    } catch (error) {
        alert('Erro ao salvar no banco:', error);
        alert(` caiu no catch Erro ao salvar produto: ${error.message}`);
    }
}
