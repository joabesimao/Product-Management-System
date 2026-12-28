import type { ProductModel } from '../modules/products/domain/product';

export interface SeedProduct extends Omit<ProductModel, 'status'> {
  photos: { folder: string; count: number };
}

// Real products with estimated prices and made-up stock.
export const catalog: SeedProduct[] = [
  {
    name: 'Calvin Klein CK One Eau de Toilette 100 ml',
    description:
      'Fragrância cítrica e compartilhável lançada em 1994. Notas de bergamota, chá verde e almíscar, para uso no dia a dia.',
    price: 349.9,
    stock: 40,
    category: 'Perfumes',
    photos: { folder: 'fragrances/calvin-klein-ck-one', count: 3 },
  },
  {
    name: 'Chanel Coco Noir Eau de Parfum 100 ml',
    description:
      'Perfume feminino oriental amadeirado, com toranja e bergamota na saída, rosa e jasmim no corpo e fundo de sândalo e patchouli.',
    price: 1290,
    stock: 12,
    category: 'Perfumes',
    photos: { folder: 'fragrances/chanel-coco-noir-eau-de', count: 3 },
  },
  {
    name: "Dior J'adore Eau de Parfum 100 ml",
    description:
      'Bouquet floral feminino com ylang-ylang, rosa damascena e jasmim, no clássico frasco em formato de ânfora.',
    price: 1099,
    stock: 15,
    category: 'Perfumes',
    photos: { folder: "fragrances/dior-j'adore", count: 3 },
  },
  {
    name: 'Dolce & Gabbana Dolce Shine Eau de Parfum 75 ml',
    description:
      'Fragrância feminina floral frutada e luminosa, com notas de manga e toranja.',
    price: 749.9,
    stock: 18,
    category: 'Perfumes',
    photos: { folder: 'fragrances/dolce-shine-eau-de', count: 3 },
  },
  {
    name: 'Gucci Bloom Eau de Parfum 100 ml',
    description:
      'Perfume floral branco feminino com jasmim, tuberosa e madressilva-da-índia.',
    price: 949.9,
    stock: 20,
    category: 'Perfumes',
    photos: { folder: 'fragrances/gucci-bloom-eau-de', count: 3 },
  },
  {
    name: 'Cadeira Knoll Saarinen Executive com Rodízios',
    description:
      'Cadeira executiva desenhada por Eero Saarinen para a Knoll. Assento e encosto estofados em vermelho, base giratória com rodízios.',
    price: 12900,
    stock: 4,
    category: 'Móveis',
    photos: {
      folder: 'furniture/knoll-saarinen-executive-conference-chair',
      count: 3,
    },
  },
  {
    name: 'Apple MacBook Pro 14" M1 Pro Cinza-espacial',
    description:
      'Notebook com chip Apple M1 Pro, tela Liquid Retina XDR de 14,2 polegadas com ProMotion de até 120 Hz, portas HDMI, SDXC e MagSafe 3.',
    price: 12999,
    stock: 10,
    category: 'Notebooks',
    photos: {
      folder: 'laptops/apple-macbook-pro-14-inch-space-grey',
      count: 3,
    },
  },
  {
    name: 'Asus ZenBook Pro Duo',
    description:
      'Notebook para criadores com tela OLED principal e segunda tela sensível ao toque ScreenPad Plus acima do teclado.',
    price: 14999,
    stock: 5,
    category: 'Notebooks',
    photos: { folder: 'laptops/asus-zenbook-pro-dual-screen-laptop', count: 3 },
  },
  {
    name: 'Huawei MateBook X Pro',
    description:
      'Ultrafino com corpo de metal e tela sensível ao toque de 13,9 polegadas na proporção 3:2, com bordas mínimas.',
    price: 8999,
    stock: 7,
    category: 'Notebooks',
    photos: { folder: 'laptops/huawei-matebook-x-pro', count: 3 },
  },
  {
    name: 'Dell XPS 13 9300',
    description:
      'Ultrabook de 13,4 polegadas com tela InfinityEdge 16:10, processador Intel Core de 10ª geração e chassi de alumínio usinado.',
    price: 7999,
    stock: 9,
    category: 'Notebooks',
    photos: { folder: 'laptops/new-dell-xps-13-9300-laptop', count: 3 },
  },
  {
    name: 'Tênis Nike Air Jordan 1 Vermelho e Preto',
    description:
      'Clássico do basquete de 1985 em cano alto, com cabedal de couro, logo Wings no tornozelo e amortecimento Air no calcanhar.',
    price: 1199.9,
    stock: 22,
    category: 'Calçados',
    photos: { folder: 'mens-shoes/nike-air-jordan-1-red-and-black', count: 4 },
  },
  {
    name: 'Tênis Puma Future Rider',
    description:
      'Tênis casual inspirado no Fast Rider dos anos 80, com cabedal leve em blocos de cor e entressola macia.',
    price: 499.9,
    stock: 35,
    category: 'Calçados',
    photos: { folder: 'mens-shoes/puma-future-rider-trainers', count: 4 },
  },
  {
    name: 'Relógio Longines Master Collection Cronógrafo',
    description:
      'Relógio suíço automático com cronógrafo, indicação de fases da lua, mostrador preto e pulseira de aço inoxidável.',
    price: 21900,
    stock: 3,
    category: 'Relógios',
    photos: { folder: 'mens-watches/longines-master-collection', count: 3 },
  },
  {
    name: 'Relógio Rolex Cellini Date Mostrador Preto',
    description:
      'Relógio social de 39 mm em ouro Everose 18 quilates, com data em submostrador às 3 horas e pulseira de couro preto.',
    price: 119000,
    stock: 1,
    category: 'Relógios',
    photos: { folder: 'mens-watches/rolex-cellini-date-black-dial', count: 3 },
  },
  {
    name: 'Relógio Rolex Datejust Aço e Ouro',
    description:
      'Relógio automático com janela de data e lente Cyclops, luneta canelada e pulseira Jubilee em aço e ouro amarelo.',
    price: 89900,
    stock: 2,
    category: 'Relógios',
    photos: { folder: 'mens-watches/rolex-datejust', count: 3 },
  },
  {
    name: 'Relógio Rolex Submariner Date Aço e Ouro',
    description:
      'Relógio de mergulho automático resistente a 300 metros, com luneta giratória unidirecional em cerâmica preta e pulseira Oyster.',
    price: 109000,
    stock: 1,
    category: 'Relógios',
    photos: { folder: 'mens-watches/rolex-submariner-watch', count: 3 },
  },
  {
    name: 'Amazon Echo Plus 2ª Geração',
    description:
      'Caixa de som inteligente com Alexa, hub Zigbee integrado para casa conectada e sensor de temperatura.',
    price: 699,
    stock: 25,
    category: 'Áudio e Casa Inteligente',
    photos: { folder: 'mobile-accessories/amazon-echo-plus', count: 2 },
  },
  {
    name: 'Apple AirPods 3ª Geração',
    description:
      'Fones sem fio com áudio espacial, equalização adaptativa, resistência a suor e água e até 30 horas de bateria com o estojo.',
    price: 1399,
    stock: 50,
    category: 'Áudio e Casa Inteligente',
    photos: { folder: 'mobile-accessories/apple-airpods', count: 3 },
  },
  {
    name: 'Apple AirPods Max Prateado',
    description:
      'Headphone over-ear com cancelamento ativo de ruído, modo ambiente, áudio espacial e até 20 horas de bateria.',
    price: 4990,
    stock: 8,
    category: 'Áudio e Casa Inteligente',
    photos: { folder: 'mobile-accessories/apple-airpods-max-silver', count: 1 },
  },
  {
    name: 'Apple HomePod mini Cinza-espacial',
    description:
      'Caixa de som inteligente compacta com som em 360 graus, Siri e controle de acessórios HomeKit.',
    price: 1099,
    stock: 16,
    category: 'Áudio e Casa Inteligente',
    photos: {
      folder: 'mobile-accessories/apple-homepod-mini-cosmic-grey',
      count: 1,
    },
  },
  {
    name: 'Carregador Apple USB 5 W com Cabo Lightning',
    description:
      'Kit com adaptador de tomada USB de 5 W e cabo Lightning para USB, para recarregar iPhone e iPod.',
    price: 219,
    stock: 80,
    category: 'Acessórios',
    photos: { folder: 'mobile-accessories/apple-iphone-charger', count: 2 },
  },
  {
    name: 'Apple Bateria MagSafe',
    description:
      'Bateria externa magnética que se prende à parte traseira de iPhones compatíveis com MagSafe e recarrega sem fio.',
    price: 899,
    stock: 14,
    category: 'Acessórios',
    photos: {
      folder: 'mobile-accessories/apple-magsafe-battery-pack',
      count: 2,
    },
  },
  {
    name: 'Apple Watch Series 4 Dourado',
    description:
      'Relógio inteligente com GPS, tela Retina OLED, sensor cardíaco, detecção de queda e resistência à água de 50 metros.',
    price: 1899,
    stock: 11,
    category: 'Relógios',
    photos: {
      folder: 'mobile-accessories/apple-watch-series-4-gold',
      count: 3,
    },
  },
  {
    name: 'Beats Flex Amarelo Yuzu',
    description:
      'Fones sem fio com cabo entre os lados, chip Apple W1, pontas magnéticas que pausam a música e até 12 horas de bateria.',
    price: 449,
    stock: 30,
    category: 'Áudio e Casa Inteligente',
    photos: {
      folder: 'mobile-accessories/beats-flex-wireless-earphones',
      count: 1,
    },
  },
  {
    name: 'Capa de Silicone com MagSafe para iPhone 12 Ameixa',
    description:
      'Capa oficial Apple em silicone com toque macio, forro de microfibra e ímãs alinhados para acessórios MagSafe.',
    price: 399,
    stock: 45,
    category: 'Acessórios',
    photos: {
      folder: 'mobile-accessories/iphone-12-silicone-case-with-magsafe-plum',
      count: 4,
    },
  },
  {
    name: 'Sabonete Líquido para Mãos Attitude Super Leaves 473 ml',
    description:
      'Sabonete líquido para mãos com ingredientes de origem vegetal, fragrância cítrica e frasco com válvula pump.',
    price: 69.9,
    stock: 60,
    category: 'Cuidados Pessoais',
    photos: { folder: 'skin-care/attitude-super-leaves-hand-soap', count: 3 },
  },
  {
    name: 'Sabonete Líquido Olay Ultra Moisture Manteiga de Karité',
    description:
      'Sabonete líquido corporal hidratante com manteiga de karité, em frasco com válvula pump.',
    price: 89.9,
    stock: 55,
    category: 'Cuidados Pessoais',
    photos: {
      folder: 'skin-care/olay-ultra-moisture-shea-butter-body-wash',
      count: 3,
    },
  },
  {
    name: 'Loção Hidratante Vaseline Men Corpo e Rosto',
    description:
      'Hidratante masculino de rápida absorção para corpo e rosto, indicado para pele seca.',
    price: 64.9,
    stock: 70,
    category: 'Cuidados Pessoais',
    photos: { folder: 'skin-care/vaseline-men-body-and-face-lotion', count: 3 },
  },
  {
    name: 'Apple iPhone 6 Cinza-espacial',
    description:
      'Smartphone com tela Retina HD de 4,7 polegadas, chip A8, câmera de 8 MP e Touch ID.',
    price: 699,
    stock: 6,
    category: 'Celulares',
    photos: { folder: 'smartphones/iphone-6', count: 3 },
  },
  {
    name: 'Apple iPhone 13 Pro 128 GB Azul-Sierra',
    description:
      'Tela Super Retina XDR de 6,1 polegadas com ProMotion, chip A15 Bionic e câmera tripla de 12 MP com zoom óptico de 3x.',
    price: 4799,
    stock: 18,
    category: 'Celulares',
    photos: { folder: 'smartphones/iphone-13-pro', count: 3 },
  },
  {
    name: 'Apple iPhone X Cinza-espacial',
    description:
      'Smartphone com tela OLED Super Retina de 5,8 polegadas, chip A11 Bionic, câmera dupla de 12 MP e Face ID.',
    price: 1599,
    stock: 9,
    category: 'Celulares',
    photos: { folder: 'smartphones/iphone-x', count: 3 },
  },
  {
    name: 'Oppo F19 Pro+ 5G',
    description:
      'Smartphone 5G com tela AMOLED de 6,43 polegadas, câmera quádrupla de 48 MP e carregamento rápido de 50 W.',
    price: 1799,
    stock: 13,
    category: 'Celulares',
    photos: { folder: 'smartphones/oppo-f19-pro-plus', count: 3 },
  },
  {
    name: 'Oppo K1',
    description:
      'Smartphone com tela AMOLED de 6,4 polegadas, leitor de digitais sob a tela e câmera frontal de 25 MP.',
    price: 1099,
    stock: 10,
    category: 'Celulares',
    photos: { folder: 'smartphones/oppo-k1', count: 4 },
  },
  {
    name: 'Realme C35',
    description:
      'Smartphone com tela Full HD+ de 6,6 polegadas, câmera tripla de 50 MP e bateria de 5.000 mAh.',
    price: 899,
    stock: 28,
    category: 'Celulares',
    photos: { folder: 'smartphones/realme-c35', count: 3 },
  },
  {
    name: 'Realme X',
    description:
      'Smartphone com tela AMOLED de 6,53 polegadas sem recortes, câmera frontal retrátil de 16 MP e câmera traseira de 48 MP.',
    price: 1199,
    stock: 0,
    category: 'Celulares',
    photos: { folder: 'smartphones/realme-x', count: 3 },
  },
  {
    name: 'Realme XT',
    description:
      'Smartphone com câmera quádrupla de 64 MP, tela Super AMOLED de 6,4 polegadas e bateria de 4.000 mAh.',
    price: 1249,
    stock: 12,
    category: 'Celulares',
    photos: { folder: 'smartphones/realme-xt', count: 3 },
  },
  {
    name: 'Samsung Galaxy S7 Preto',
    description:
      'Smartphone com tela Super AMOLED Quad HD de 5,1 polegadas, câmera de 12 MP e resistência à água e poeira IP68.',
    price: 749,
    stock: 8,
    category: 'Celulares',
    photos: { folder: 'smartphones/samsung-galaxy-s7', count: 3 },
  },
  {
    name: 'Samsung Galaxy S8 Preto',
    description:
      'Smartphone com tela Infinita Super AMOLED de 5,8 polegadas, câmera de 12 MP e resistência à água e poeira IP68.',
    price: 949,
    stock: 10,
    category: 'Celulares',
    photos: { folder: 'smartphones/samsung-galaxy-s8', count: 3 },
  },
  {
    name: 'Samsung Galaxy S10 Preto',
    description:
      'Smartphone com tela Dynamic AMOLED de 6,1 polegadas, câmera tripla e leitor de digitais ultrassônico sob a tela.',
    price: 1499,
    stock: 14,
    category: 'Celulares',
    photos: { folder: 'smartphones/samsung-galaxy-s10', count: 3 },
  },
  {
    name: 'Vivo S1',
    description:
      'Smartphone com tela Super AMOLED de 6,38 polegadas, câmera traseira tripla, câmera frontal de 32 MP e bateria de 4.500 mAh.',
    price: 1149,
    stock: 9,
    category: 'Celulares',
    photos: { folder: 'smartphones/vivo-s1', count: 3 },
  },
  {
    name: 'Vivo V9 Dourado',
    description:
      'Smartphone com tela Full HD+ de 6,3 polegadas, câmera traseira dupla e câmera frontal de 24 MP.',
    price: 799,
    stock: 7,
    category: 'Celulares',
    photos: { folder: 'smartphones/vivo-v9', count: 3 },
  },
  {
    name: 'Vivo X21 Vermelho',
    description:
      'Smartphone com tela Super AMOLED de 6,28 polegadas, câmera traseira dupla e corpo com acabamento em vidro.',
    price: 1099,
    stock: 0,
    category: 'Celulares',
    photos: { folder: 'smartphones/vivo-x21', count: 3 },
  },
  {
    name: 'Apple iPad mini 6ª Geração Estelar',
    description:
      'Tablet com tela Liquid Retina de 8,3 polegadas, chip A15 Bionic, Touch ID no botão superior e suporte ao Apple Pencil de 2ª geração.',
    price: 3999,
    stock: 15,
    category: 'Tablets',
    photos: { folder: 'tablets/ipad-mini-2021-starlight', count: 4 },
  },
  {
    name: 'Samsung Galaxy Tab S8+ Grafite',
    description:
      'Tablet com tela Super AMOLED de 12,4 polegadas a 120 Hz, Snapdragon 8 Gen 1 e caneta S Pen inclusa.',
    price: 4499,
    stock: 11,
    category: 'Tablets',
    photos: { folder: 'tablets/samsung-galaxy-tab-s8-plus-grey', count: 4 },
  },
  {
    name: 'Samsung Galaxy Tab S 10.5 Branco',
    description:
      'Tablet fino e leve com tela Super AMOLED de 10,5 polegadas e resolução de 2560 x 1600 pixels.',
    price: 999,
    stock: 5,
    category: 'Tablets',
    photos: { folder: 'tablets/samsung-galaxy-tab-white', count: 4 },
  },
  {
    name: 'Bolsa Prada Galleria Azul-clara',
    description:
      'Bolsa estruturada com alças de mão, fechos de zíper e logo triangular em metal esmaltado.',
    price: 24900,
    stock: 2,
    category: 'Bolsas',
    photos: { folder: 'womens-bags/prada-women-bag', count: 3 },
  },
  {
    name: 'Relógio IWC Ingenieur Automatic Aço',
    description:
      'Relógio suíço automático em aço inoxidável, com mostrador preto, ponteiros luminosos e janela de data.',
    price: 34900,
    stock: 2,
    category: 'Relógios',
    photos: {
      folder: 'womens-watches/iwc-ingenieur-automatic-steel',
      count: 3,
    },
  },
];
