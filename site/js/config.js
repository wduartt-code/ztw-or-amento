/* Configuração do orçamento: nomes, valores e o texto do desconto. Troque aqui; o site lê tudo deste arquivo. */
window.CONFIG = {
  cliente: 'ZTW Empreendimentos',
  clienteCurto: 'ZTW',                 // usado no título do fechamento

  // botão do fechamento: abre o WhatsApp com a mensagem já escrita (número com DDI 55 + DDD)
  whatsapp: '5547984180547',
  mensagem: 'Olá! Vi o orçamento e quero iniciar os projetos.',

  // uma apresentação comercial por empreendimento (cards 2, 3 e 4)
  apresentacoes: ['Carbon Residente', 'Vale do Silício', 'Space One Tower'],

  // valores em reais: "de" aparece primeiro; com o desconto, o valor cai para "por"
  precos: {
    mapa: { de: 14320, por: 9400 },
    apresentacao: { de: 5210, por: 3280 },
  },
  desconto: 'Desconto indicação Alexandre SNI',

  // demonstração do mapa (card 1): posições ilustrativas na vista aérea de Itapema
  // (vista = Centro, brisa = Canto da Praia, horizonte = Meia Praia)
  mapaDemo: [
    { nome: 'Empreendimento A', mapa: 'vista' },
    { nome: 'Empreendimento B', mapa: 'brisa' },
    { nome: 'Empreendimento C', mapa: 'horizonte' },
  ],
};
