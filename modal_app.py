import modal




image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("espeak-ng", "libsndfile1", "ffmpeg")
    .pip_install_from_requirements("backend/requirements.txt")
    # Bake the models into the image so cold starts do not re-download them.
    .run_commands(
        'python -c "from kokoro import KPipeline; KPipeline(lang_code=\'a\'); KPipeline(lang_code=\'b\')"'
    )
    .run_commands(
        'python -c "from faster_whisper import WhisperModel; WhisperModel(\'base\')"'
    )
    .add_local_dir("backend", remote_path="/root/backend", ignore=["tests", "__pycache__"])
)

app = modal.App("sonora-api", image=image)
@app.function(
    cpu=4,
    memory=4096,
    min_containers=0,
    scaledown_window=300,
    timeout=600,
    secrets=[modal.Secret.from_dict({"ALLOWED_ORIGINS": "*"})],
)
@modal.asgi_app()
def web():
    import sys  # pylint: disable=import-outside-toplevel
    sys.path.insert(0, "/root/backend")
    from app import app as fastapi_app  # type: ignore[import-not-found]  # pylint: disable=import-error,import-outside-toplevel
    return fastapi_app
