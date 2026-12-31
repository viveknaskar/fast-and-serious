import base64
h=open('web/index.html').read().replace('/*FONTS*/',open('web/fonts.css').read());js='// fast.wasm: the Blood program (core.blood, levels.blood, bots.blood, game.blood), compiled.\nconst WASM="'+base64.b64encode(open('fast.wasm','rb').read()).decode()+'";\n'+''.join(open('web/'+f).read() for f in ['models.js','surface.js','post.js','look.js','garage.js','worlds.js','crash.js','audio.js','main.js'])
assert '</script' not in js
open('index.html','w').write(h.replace('/*SCRIPT*/','{\n'+js+'}'));print(len(h)+len(js))
