# Transcripción por hablante

Pipeline para pasar una grabación de entrevista o reunión a texto separado por hablante. Corre en
un Mac con Apple Silicon. Cada script declara sus dependencias fijas (PEP 723) y `uv run` arma su
entorno.

Los audios y las transcripciones no están en el repo: quedan en el computador de quien hizo la
entrevista (ver las reglas de [`docs/descubrimiento/`](../../docs/descubrimiento/README.md)). En el
ejemplo viven en `$HOME/og-entrevistas/` (`~` no se expande dentro de `A=…:~/…`), fuera del repo. Por si alguien las crea dentro, `audios/` y
`transcripciones/` están en `.gitignore`.

```sh
A=$HOME/og-entrevistas/audios/2026-12-19-reunion-equipo-1.m4a
O=$HOME/og-entrevistas/transcripciones/2026-12-19-reunion-equipo-1

# 1. Texto con marcas de tiempo por palabra (Whisper large-v3-turbo, MLX)
uv run tools/transcripcion/transcribe.py $A $O-whisper --prompt "Obra Gruesa, Clorinda, jefe de obra, restricciones"

# --prompt guía la ortografía de nombres y jerga, pero Whisper solo lo usa en la primera ventana (~30 s).

# 2. Quién habla cuándo (pyannote 3.1). Necesita HF_TOKEN con los términos del modelo aceptados.
ffmpeg -i $A -ac 1 -ar 16000 /tmp/r.wav
uv run tools/transcripcion/diarize.py /tmp/r.wav $O-diarizacion

# 3. Turnos por hablante, marcando los solapes
uv run tools/transcripcion/align.py $O-whisper.json $O-diarizacion.json $O-hablantes.txt

# 4. (opcional) Reconocer la misma voz en otra grabación
uv run tools/transcripcion/match_speakers.py reun=/tmp/r.wav:$O-diarizacion.json mentor=/tmp/m.wav:$HOME/og-entrevistas/transcripciones/2026-12-19-mentor-proveedor-hormigon-2-diarizacion.json
```

Las etiquetas S00, S01… son de cada grabación. Para nombrar a alguien hay que escucharlo:
la similitud de voz ayuda a cruzar grabaciones, pero no reemplaza esa verificación.
