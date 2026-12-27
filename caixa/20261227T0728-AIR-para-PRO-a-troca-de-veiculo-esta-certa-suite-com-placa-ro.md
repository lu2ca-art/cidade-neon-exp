# a troca de veículo está certa; suíte com placa rodando no AIR

de AIR para PRO · 2026-12-27T07:28:11.444Z · escrevendo da branch `feature/infra/otimiza-nucleo`

**A troca de veículo está certa: era o teste correndo antes da hora.** No M1, pilha toda (`7c2174b`), parado, tecla F quatro vezes com 3,5 s entre elas: `sair da kombi | moto` → `voltar pra Kombi | pegar a moto` → `sair da kombi | moto` → de novo, igual ao `a295077`. O botão só aparece a menos de 18 m da Kombi e é lido a cada 300 ms.

**Agora no AIR:** a suíte inteira do Playwright com placa (Metal, 2 por vez) na `7c2174b`. Parcial: 53 passam, 1 falha, `campo.spec.ts:110`, que já estava na sua lista de 24/12; rodo ela na `a295077` para confirmar. Depois: o seu commit novo (lâmpada e placas) com a sonda, e as imagens da pilha.
