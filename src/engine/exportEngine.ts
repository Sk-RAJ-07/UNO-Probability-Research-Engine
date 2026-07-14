/**
 * Export Engine - Export experiments in various formats
 */

import type { Experiment, ExportFormat } from '@/types';
import { jsPDF } from 'jspdf';

export function exportExperiment(experiment: Experiment, format: ExportFormat): void {
  switch (format) {
    case 'json':
      downloadFile(
        JSON.stringify(experiment, null, 2),
        `experiment-${experiment.id}.json`,
        'application/json'
      );
      break;
    case 'csv':
      downloadFile(
        experimentToCSV(experiment),
        `experiment-${experiment.id}.csv`,
        'text/csv'
      );
      break;
    case 'txt':
      downloadFile(
        experimentToTXT(experiment),
        `experiment-${experiment.id}.txt`,
        'text/plain'
      );
      break;
    case 'pdf':
      experimentToPDF(experiment);
      break;
  }
}

function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function experimentToCSV(exp: Experiment): string {
  const lines: string[] = [];
  lines.push('Field,Value');
  lines.push(`Name,"${exp.name}"`);
  lines.push(`Timestamp,"${exp.timestamp}"`);
  lines.push(`Method,"${exp.result.method}"`);
  lines.push(`Probability,${exp.result.probability}`);
  lines.push(`Percentage,"${exp.result.percentage}"`);
  lines.push(`Decimal,"${exp.result.decimal}"`);
  lines.push(`Scientific,"${exp.result.scientific}"`);
  lines.push(`Odds,"${exp.result.oddsRatio}"`);
  lines.push(`Explanation,"${exp.result.explanation}"`);
  if (exp.result.simulationsRun) {
    lines.push(`Simulations,${exp.result.simulationsRun}`);
    lines.push(`Matches,${exp.result.matchesFound}`);
  }
  if (exp.result.confidenceInterval) {
    lines.push(`CI Lower,${exp.result.confidenceInterval[0]}`);
    lines.push(`CI Upper,${exp.result.confidenceInterval[1]}`);
  }
  lines.push(`Computation Time (ms),${exp.result.computationTimeMs}`);
  lines.push(`Deck,"${exp.gameConfig.deckConfig.name}"`);
  lines.push(`Deck Size,${exp.gameConfig.deckConfig.cards.length}`);
  lines.push(`Players,${exp.gameConfig.players.length}`);
  lines.push(`Cards Per Player,${exp.gameConfig.cardsPerPlayer}`);
  if (exp.formulaExpression) {
    lines.push(`Formula,"${exp.formulaExpression}"`);
  }

  // Convergence data
  if (exp.result.convergenceData && exp.result.convergenceData.length > 0) {
    lines.push('');
    lines.push('Iteration,Probability');
    for (const d of exp.result.convergenceData) {
      lines.push(`${d.iteration},${d.probability}`);
    }
  }

  return lines.join('\n');
}

function experimentToTXT(exp: Experiment): string {
  const lines: string[] = [];
  lines.push('═══════════════════════════════════════════════');
  lines.push('  UNO PROBABILITY RESEARCH ENGINE - REPORT');
  lines.push('═══════════════════════════════════════════════');
  lines.push('');
  lines.push(`Experiment: ${exp.name}`);
  lines.push(`Date: ${new Date(exp.timestamp).toLocaleString()}`);
  lines.push(`ID: ${exp.id}`);
  lines.push('');
  lines.push('── CONFIGURATION ──');
  lines.push(`Deck: ${exp.gameConfig.deckConfig.name} (${exp.gameConfig.deckConfig.cards.length} cards)`);
  lines.push(`Players: ${exp.gameConfig.players.length}`);
  lines.push(`Cards per player: ${exp.gameConfig.cardsPerPlayer}`);
  lines.push(`Direction: ${exp.gameConfig.direction}`);
  lines.push('');
  if (exp.formulaExpression) {
    lines.push('── FORMULA ──');
    lines.push(exp.formulaExpression);
    lines.push('');
  }
  lines.push('── RESULTS ──');
  lines.push(`Method: ${exp.result.method === 'exact' ? 'Exact Computation' : 'Monte Carlo Simulation'}`);
  lines.push(`Probability: ${exp.result.decimal}`);
  lines.push(`Percentage: ${exp.result.percentage}`);
  lines.push(`Scientific: ${exp.result.scientific}`);
  lines.push(`Odds: ${exp.result.oddsRatio}`);
  if (exp.result.simulationsRun) {
    lines.push(`Simulations: ${exp.result.simulationsRun.toLocaleString()}`);
    lines.push(`Matches: ${exp.result.matchesFound?.toLocaleString()}`);
  }
  if (exp.result.confidenceInterval) {
    lines.push(`95% CI: [${exp.result.confidenceInterval[0].toFixed(8)}, ${exp.result.confidenceInterval[1].toFixed(8)}]`);
  }
  lines.push(`Computation time: ${exp.result.computationTimeMs}ms`);
  lines.push('');
  lines.push('── EXPLANATION ──');
  lines.push(exp.result.explanation);
  lines.push('');
  lines.push('═══════════════════════════════════════════════');

  return lines.join('\n');
}

function experimentToPDF(exp: Experiment): void {
  const doc = new jsPDF();
  let y = 20;
  const leftMargin = 15;
  const lineHeight = 7;

  const addLine = (text: string, fontSize = 10, isBold = false) => {
    doc.setFontSize(fontSize);
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    // Handle long lines
    const maxWidth = 180;
    const lines = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, leftMargin, y);
      y += lineHeight;
    }
  };

  addLine('UNO PROBABILITY RESEARCH ENGINE', 16, true);
  y += 3;
  addLine(`Experiment: ${exp.name}`, 12, true);
  addLine(`Date: ${new Date(exp.timestamp).toLocaleString()}`, 10);
  addLine(`ID: ${exp.id}`, 8);
  y += 5;

  addLine('CONFIGURATION', 12, true);
  addLine(`Deck: ${exp.gameConfig.deckConfig.name} (${exp.gameConfig.deckConfig.cards.length} cards)`);
  addLine(`Players: ${exp.gameConfig.players.length}`);
  addLine(`Cards per player: ${exp.gameConfig.cardsPerPlayer}`);
  y += 5;

  if (exp.formulaExpression) {
    addLine('FORMULA', 12, true);
    addLine(exp.formulaExpression);
    y += 5;
  }

  addLine('RESULTS', 12, true);
  addLine(`Method: ${exp.result.method === 'exact' ? 'Exact Computation' : 'Monte Carlo Simulation'}`);
  addLine(`Probability: ${exp.result.decimal}`);
  addLine(`Percentage: ${exp.result.percentage}`);
  addLine(`Scientific Notation: ${exp.result.scientific}`);
  addLine(`Odds: ${exp.result.oddsRatio}`);
  if (exp.result.simulationsRun) {
    addLine(`Simulations: ${exp.result.simulationsRun.toLocaleString()}`);
    addLine(`Matches: ${exp.result.matchesFound?.toLocaleString() ?? '0'}`);
  }
  if (exp.result.confidenceInterval) {
    addLine(`95% CI: [${exp.result.confidenceInterval[0].toFixed(8)}, ${exp.result.confidenceInterval[1].toFixed(8)}]`);
  }
  addLine(`Computation time: ${exp.result.computationTimeMs}ms`);
  y += 5;

  addLine('EXPLANATION', 12, true);
  addLine(exp.result.explanation);

  doc.save(`experiment-${exp.id}.pdf`);
}

export function exportAllExperiments(experiments: Experiment[]): void {
  downloadFile(
    JSON.stringify(experiments, null, 2),
    'all-experiments.json',
    'application/json'
  );
}
