"""Generates real downloadable deliverables for house items: storyboard kits (json + roteiro + HTML motion preview)
and After Effects ExtendScript (.jsx) tools."""
import io
import json
import zipfile


def _preview_html(p: dict) -> str:
    pv = p.get("preview", {})
    pal = pv.get("palette", {})
    scenes = pv.get("scenes", [])
    data = json.dumps({"title": p["title"], "palette": pal, "scenes": scenes}, ensure_ascii=False)
    return """<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>%s — Motion preview</title>
<style>
:root{--bg:%s;--surface:%s;--accent:%s;--accent2:%s;--text:%s}
*{box-sizing:border-box;margin:0}body{background:var(--bg);color:var(--text);font-family:Inter,system-ui,sans-serif;
display:grid;place-items:center;min-height:100vh;overflow:hidden}
.stage{width:min(92vw,1280px);aspect-ratio:16/9;background:var(--bg);position:relative;overflow:hidden;border-radius:18px}
.scene{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:8%%;opacity:0}
.scene.on{animation:in .7s cubic-bezier(.16,1,.3,1) forwards}
.label{font:600 14px/1 monospace;letter-spacing:.2em;text-transform:uppercase;color:var(--accent);margin-bottom:24px}
.title{font:800 clamp(32px,6vw,84px)/1.02 system-ui;letter-spacing:-.03em}
.title span{display:inline-block;opacity:0;transform:translateY(40px);animation:w .6s cubic-bezier(.34,1.56,.64,1) forwards}
.text{margin-top:22px;font-size:clamp(16px,2vw,26px);opacity:.75}
.card{position:absolute;right:6%%;bottom:10%%;width:28%%;aspect-ratio:4/3;background:var(--surface);border:1px solid rgba(255,255,255,.1);
border-radius:16px;animation:float 3s ease-in-out infinite}
.card i{display:block;height:10%%;margin:8%%;border-radius:6px;background:var(--accent)}
.card i:nth-child(2){width:60%%;background:var(--accent2)}
.bar{position:absolute;left:0;bottom:0;height:4px;background:var(--accent);animation:bar linear forwards}
@keyframes in{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}
@keyframes w{to{opacity:1;transform:none}}
@keyframes float{50%%{transform:translateY(-14px) rotate(-2deg)}}
@keyframes bar{from{width:0}to{width:100%%}}
</style></head><body><div class="stage" id="s"></div>
<script>
const D=%s;const s=document.getElementById('s');let i=0;
function show(){s.innerHTML='';const c=D.scenes[i%%D.scenes.length];const el=document.createElement('div');el.className='scene on';
el.innerHTML='<div class="label">'+c.label+'</div><div class="title">'+c.title.split(' ').map((w,k)=>'<span style="animation-delay:'+(k*0.09)+'s">'+w+'&nbsp;</span>').join('')+'</div><div class="text">'+(c.text||'')+'</div>';
s.appendChild(el);const card=document.createElement('div');card.className='card';card.innerHTML='<i></i><i></i><i></i>';s.appendChild(card);
const b=document.createElement('div');b.className='bar';b.style.animationDuration='3s';s.appendChild(b);i++;}
show();setInterval(show,3000);
</script></body></html>""" % (p["title"], pal.get("bg", "#0B0B10"), pal.get("surface", "#151524"), pal.get("accent", "#D7FF2F"),
       pal.get("accent2", "#2EE9C6"), pal.get("text", "#F5F6FA"), data)


def _roteiro_md(p: dict) -> str:
    pv = p.get("preview", {})
    lines = [f"# {p['title']} — Roteiro narrativo", "", p.get("subtitle", ""), "",
             f"Formatos: {', '.join(p.get('aspects', []))} • Duração: {p.get('duration', '')} • Mockup: {pv.get('mockup', '')}", ""]
    for i, s in enumerate(pv.get("scenes", []), 1):
        lines += [f"## Cena {i} — {s.get('label')}", f"- Texto na tela: **{s.get('title')}**",
                  f"- Apoio: {s.get('text') or '—'}", "- Referência personalizada: insira seu print/logo/vídeo no placeholder REPLACE_SCREEN", ""]
    return "\n".join(lines)


GUIA = """# Guia de edição — mercadomotion.ai

1. Abra `storyboard.json` e troque os textos de cada cena pelos seus (mantenha frases curtas).
2. Ajuste a paleta (`palette`) com as cores da sua marca.
3. Abra `preview.html` no navegador para ver a animação com seus textos e cores (grave a tela em 60fps se quiser um rascunho rápido).
4. No After Effects/Premiere, use o roteiro (`roteiro.md`) como guia de cenas e ritmo: Gancho → Problema → Solução → Benefícios → CTA.
5. Substitua as telas dos mockups pelas referências do seu cliente (prints, logos, vídeos) nas camadas REPLACE_*.

Licença: uso comercial em projetos do comprador. Proibida a revenda do arquivo.
"""


JSX = {
    "text_animator": r"""// AutoMotion Text Animator — mercadomotion.ai
// Selecione uma camada de texto e execute: File > Scripts > Run Script File
(function () {
  var comp = app.project.activeItem;
  if (!(comp instanceof CompItem) || comp.selectedLayers.length === 0) { alert("Selecione uma camada de texto."); return; }
  var style = prompt("Estilo: pop, slide, blur, typewriter, bounce, mask", "pop");
  var delay = parseFloat(prompt("Atraso entre palavras (s)", "0.08")) || 0.08;
  app.beginUndoGroup("AutoMotion Text");
  for (var i = 0; i < comp.selectedLayers.length; i++) {
    var layer = comp.selectedLayers[i];
    if (!(layer instanceof TextLayer)) continue;
    var anim = layer.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
    anim.name = "AutoMotion " + style;
    var sel = anim.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
    sel.property("ADBE Text Range Advanced").property("ADBE Text Range Units").setValue(2);
    sel.property("ADBE Text Range Advanced").property("ADBE Text Selector Mode").setValue(1);
    var props = anim.property("ADBE Text Animator Properties");
    props.addProperty("ADBE Text Opacity").setValue(0);
    if (style === "pop" || style === "bounce") props.addProperty("ADBE Text Scale 3D").setValue([0, 0, 100]);
    if (style === "slide" || style === "mask") props.addProperty("ADBE Text Position 3D").setValue([0, 60, 0]);
    if (style === "blur") props.addProperty("ADBE Text Blur").setValue([30, 30]);
    var off = sel.property("ADBE Text Percent Offset");
    var words = layer.property("ADBE Text Properties").property("ADBE Text Document").value.text.split(" ").length;
    var t0 = comp.time;
    off.setValueAtTime(t0, 0);
    off.setValueAtTime(t0 + Math.max(0.3, words * delay), 100);
    if (style === "bounce") off.expression = "amp=.06;freq=3;decay=6;n=0;if(numKeys>0){n=nearestKey(time).index;if(key(n).time>time)n--;}if(n>0){t=time-key(n).time;v=velocityAtTime(key(n).time-thisComp.frameDuration/10);value+v*amp*Math.sin(freq*t*2*Math.PI)/Math.exp(decay*t);}else value";
  }
  app.endUndoGroup();
})();
""",
    "mockup_replacer": r"""// Mockup Replacer Pro — mercadomotion.ai
// 1) Selecione no painel Project o arquivo (print/vídeo) do cliente. 2) Execute o script.
// Todas as camadas cujo nome começa com REPLACE_ em todas as comps terão a fonte substituída.
(function () {
  var sel = app.project.selection;
  if (sel.length !== 1 || !(sel[0] instanceof FootageItem)) { alert("Selecione 1 footage no painel Project."); return; }
  var src = sel[0], count = 0;
  app.beginUndoGroup("Mockup Replacer");
  for (var i = 1; i <= app.project.numItems; i++) {
    var it = app.project.item(i);
    if (!(it instanceof CompItem)) continue;
    for (var j = 1; j <= it.numLayers; j++) {
      var l = it.layer(j);
      if (l.name.indexOf("REPLACE_") === 0 && l instanceof AVLayer) {
        var w = l.width, h = l.height;
        l.replaceSource(src, false);
        var s = Math.max(w / src.width, h / src.height) * 100;
        l.property("ADBE Transform Group").property("ADBE Scale").setValue([s, s]);
        count++;
      }
    }
  }
  app.endUndoGroup();
  alert(count + " telas substituídas.");
})();
""",
    "render_booster": r"""// Render Queue Booster — mercadomotion.ai
// Selecione comps no painel Project e execute. Cada comp vai para a fila com nome padronizado.
(function () {
  var sel = app.project.selection, n = 0;
  var d = new Date(), stamp = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  var folder = Folder.selectDialog("Pasta de saída");
  if (!folder) return;
  for (var i = 0; i < sel.length; i++) {
    if (!(sel[i] instanceof CompItem)) continue;
    var c = sel[i], ratio = c.width > c.height ? "16x9" : (c.width < c.height ? "9x16" : "1x1");
    var rq = app.project.renderQueue.items.add(c);
    rq.outputModule(1).file = new File(folder.fsName + "/" + c.name.replace(/[^a-z0-9_-]/gi, "_") + "_" + ratio + "_" + stamp);
    n++;
  }
  alert(n + " comps adicionadas à fila de render.");
})();
""",
    "expressions": r"""// Kinetic Bounce — aplica bounce nas propriedades selecionadas (com keyframes)
(function () {
  var comp = app.project.activeItem;
  if (!(comp instanceof CompItem)) { alert("Abra uma comp."); return; }
  var props = comp.selectedProperties, n = 0;
  app.beginUndoGroup("Kinetic Bounce");
  for (var i = 0; i < props.length; i++) {
    if (props[i].canSetExpression) {
      props[i].expression = "amp=.05;freq=2.5;decay=5;n=0;if(numKeys>0){n=nearestKey(time).index;if(key(n).time>time)n--;}if(n>0){t=time-key(n).time;v=velocityAtTime(key(n).time-thisComp.frameDuration/10);value+v*amp*Math.sin(freq*t*2*Math.PI)/Math.exp(decay*t);}else value";
      n++;
    }
  }
  app.endUndoGroup();
  alert("Bounce aplicado em " + n + " propriedades.");
})();
""",
}

EXPRESSIONS_TXT = """// Kinetic Expressions Kit — mercadomotion.ai
// 1. Bounce (posição/escala com keyframes)
amp=.05;freq=2.5;decay=5;n=0;if(numKeys>0){n=nearestKey(time).index;if(key(n).time>time)n--;}if(n>0){t=time-key(n).time;v=velocityAtTime(key(n).time-thisComp.frameDuration/10);value+v*amp*Math.sin(freq*t*2*Math.PI)/Math.exp(decay*t);}else value
// 2. Loop infinito de keyframes
loopOut("cycle")
// 3. Wiggle suave
wiggle(1.5, 12)
// 4. Contador numérico (Source Text) — crie um Slider Control "Valor"
Math.round(effect("Valor")("Slider")).toLocaleString()
// 5. Rotação contínua
time*45
// 6. Pulso de escala
s=100+Math.sin(time*6)*4;[s,s]
// 7. Flutuação (posição)
[value[0], value[1]+Math.sin(time*2)*12]
// 8. Typewriter (Source Text) — Slider "Progresso" 0-100
txt=value;txt.substr(0, Math.round(txt.length*effect("Progresso")("Slider")/100))
// 9. Opacidade piscando
Math.sin(time*10)>0?100:40
// 10. Seguir camada com atraso
thisComp.layer("Alvo").transform.position.valueAtTime(time-.1)
"""


def template_kit_files(p: dict) -> list:
    pv = p.get("preview", {})
    story = {"template": p["title"], "slug": p["slug"], "aspects": p.get("aspects"), "duration": p.get("duration"),
             "mockup": pv.get("mockup"), "variant": pv.get("variant"), "palette": pv.get("palette"),
             "fonts": {"titulos": "Space Grotesk 700", "texto": "Figtree 500"},
             "scenes": [{**s, "duracao_s": 3} for s in pv.get("scenes", [])]}
    return [("storyboard.json", json.dumps(story, ensure_ascii=False, indent=2).encode()),
            ("roteiro.md", _roteiro_md(p).encode()),
            ("preview.html", _preview_html(p).encode()),
            ("GUIA-DE-EDICAO.md", GUIA.encode())]


def plugin_files(p: dict) -> list:
    key = p.get("kit")
    files = []
    if key in JSX:
        files.append((f"{p['slug']}.jsx", JSX[key].encode()))
    if key == "expressions":
        files.append(("expressoes.txt", EXPRESSIONS_TXT.encode()))
    files.append(("LEIA-ME.md", (f"# {p['title']}\n\n{p.get('description', '')}\n\nInstalação: After Effects > File > Scripts > "
                                 "Run Script File... e selecione o arquivo .jsx. Para fixar no menu, copie para a pasta "
                                 "Scripts do After Effects.\n").encode()))
    return files


def build_zip(files: list) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, data in files:
            z.writestr(name, data)
    return buf.getvalue()
