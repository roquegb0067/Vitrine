function updateFileName(input) {
    const fileName = document.getElementById('file-name');
    if (input.files && input.files.length > 0) {
        fileName.textContent = input.files[0].name;
    } else {
        fileName.textContent = 'Nenhum arquivo escolhido';
    }
}
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form-cadastro');
    const fileInput = document.getElementById('file-upload');
    const fileNameSpan = document.getElementById('file-name');
    
    // Atualiza o nome do arquivo selecionado na tela
    fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            fileNameSpan.textContent = e.target.files[0].name;
        } else {
            fileNameSpan.textContent = 'Nenhum arquivo escolhido';
        }
    });
    
    // Captura o envio do formulário e converte os dados para JSON
    form.addEventListener('submit', (e) => {
        e.preventDefault(); // Impede o recarregamento da página
        
        // Captura os valores dos campos
        const produto = document.getElementById('produto').value;
        const descricao = document.getElementById('descricao').value;
        const valor = parseFloat(document.getElementById('valor').value.replace(',', '.')) || 0;
        const estoque = parseInt(document.getElementById('estoque').value, 10) || 0;
        const telefone = document.getElementById('telefone').value;
        
        // Trata as informações do arquivo de imagem
        let imagemInfo = null;
        if (fileInput.files.length > 0) {
            const file = fileInput.files[0];
            imagemInfo = {
                nome: file.name,
                tamanhoBytes: file.size,
                tipo: file.type
            };
        }
        
        // Cria o objeto JavaScript com todos os dados
        const dadosFormulario = {
            produto: produto,
            descricao: descricao,
            valor: valor,
            estoque: estoque,
            telefone: telefone,
            imagem: imagemInfo
        };
        
        // Converte o objeto para string JSON
        const jsonDados = JSON.stringify(dadosFormulario, null, 2);
        
        // Exibe o JSON no console
        console.log("JSON de saída:", jsonDados);
        
        alert("Dados salvos e convertidos para JSON! Abra o console do navegador (F12) para visualizar.");
        
        // Exemplo de como enviar esse JSON para o backend via API:
        
        // Substitua o trecho final do evento submit por:
        fetch('http://127.0.0.1:3000/api/produtos', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: jsonDados
            })
            .then(async (response) => {
                if (!response.ok) throw new Error(await response.text());
                return response.json();
            })
            .then(data => {
                alert(`${data.mensagem} ID registrado: ${data.id}`);
            })
            .catch(error => {
                console.error('Erro ao salvar no banco:', error);
                alert('Erro ao salvar o produto!');
            });
        
    });
});