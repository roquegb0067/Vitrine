async function enviarProduto() {

    const fileInput = document.getElementById('imagem-produto');

    const produto = document.getElementById('nome-produto').value;
    const descricao = document.getElementById('descricao-produto').value;

    const valor =
        parseFloat(
            document
                .getElementById('valor-produto')
                .value
                .replace(',', '.')
        ) || 0;

    const estoque =
        parseInt(
            document.getElementById('estoque').value,
            10
        ) || 0;

    const telefone = document.getElementById('telefone').value;


    // Cria o formulário multipart
    const dadosFormulario = new FormData();

    dadosFormulario.append('produto', produto);
    dadosFormulario.append('descricao', descricao);
    dadosFormulario.append('valor', valor);
    dadosFormulario.append('estoque', estoque);
    dadosFormulario.append('telefone', telefone);


    // Adiciona o ARQUIVO de verdade
    if (fileInput && fileInput.files.length > 0) {

        const file = fileInput.files[0];

        dadosFormulario.append('imagem', file);
    }


    try {

        const response = await fetch('/api/produtos', {
            method: 'POST',
            body: dadosFormulario
        });


        if (!response.ok) {

            const erroTexto = await response.text();

            throw new Error(
                erroTexto || 'Erro ao processar requisição'
            );
        }


        const data = await response.json();

        alert(
            `${data.mensagem} ID registrado: ${data.id}`
        );


        document.getElementById('file-name').textContent =
            'Nenhum arquivo escolhido';


    } catch (error) {

        console.error(
            'Erro ao salvar produto:',
            error
        );

        alert(
            `Erro ao salvar produto: ${error.message}`
        );
    }
}