import { generateQuestion } from './src/reasoning/engine/generate';
import './src/reasoning/engine/generators';

async function test() {
  const q = await generateQuestion('nv.matrix.2x2', 12345);
  console.log('Prompt:', String(q.prompt).substring(0, 80));
  console.log('Options:', q.options.length);
  console.log('Hash:', String(q.structuralHash).substring(0, 16));
  console.log('Sig:', q.logicSignature);
}
test().catch(console.error);