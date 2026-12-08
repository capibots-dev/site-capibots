// Recorta a imagem com a grade de avatares (6 linhas x 10 colunas) em 60 arquivos redondos-prontos:
// public/images/caplingo/avatares/01.png ... 60.png (160x160, a borda redonda é feita no site).
// Uso: node scripts/recortar-avatares.mjs caminho/da/imagem.png
// Só funciona no macOS (usa o `sips`). Depois de rodar, confira o resultado em /caplingo/placar.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const entrada = process.argv[2];
if (!entrada || !fs.existsSync(entrada)) {
  console.error('Uso: node scripts/recortar-avatares.mjs caminho/da/imagem.png');
  process.exit(1);
}
const saida = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/images/caplingo/avatares');
fs.mkdirSync(saida, { recursive: true });

const medidas = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', entrada]).toString();
const L = Number(/pixelWidth: (\d+)/.exec(medidas)[1]);
const A = Number(/pixelHeight: (\d+)/.exec(medidas)[1]);

// Centros e tamanho em fração da imagem, medidos pixel a pixel na grade de 1200x896 (6 linhas x 10 colunas,
// círculos de ~105 px). Se a imagem tiver outra proporção, refaça a medição.
const COLUNAS = [93.5, 207, 321, 435, 548.5, 662.5, 776, 890, 1004, 1118.5].map((x) => x / 1200);
const LINHAS = [202.5, 329.5, 455.5, 580, 704, 826].map((y) => y / 896);
const LADO = 109 / 1200; // um pouco maior que o círculo, para não cortar a borda

const lado = Math.round(LADO * L);
let n = 0;
for (const fy of LINHAS) {
  for (const fx of COLUNAS) {
    n += 1;
    const x = Math.max(0, Math.min(L - lado, Math.round(fx * L - lado / 2)));
    const y = Math.max(0, Math.min(A - lado, Math.round(fy * A - lado / 2)));
    const arquivo = path.join(saida, `${String(n).padStart(2, '0')}.png`);
    execFileSync('sips', ['-s', 'format', 'png', '-c', String(lado), String(lado), '--cropOffset', String(y), String(x), entrada, '--out', arquivo], { stdio: 'ignore' });
    execFileSync('sips', ['-z', '160', '160', arquivo], { stdio: 'ignore' });
  }
}
console.log(`${n} avatares gravados em ${saida}`);
