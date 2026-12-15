"""OPTIONAL server mode: deploy the FastAPI backend on Modal (`modal deploy modal_app.py`).
Not needed in the default browser mode. Requires a Modal account with a payment method."""
import modal

image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("espeak-ng", "libsndfile1")
    .pip_install_from_requirements("backend/requirements.txt")
    .run_commands("python -c \"from kokoro import KPipeline; KPipeline(lang_code='a'); KPipeline(lang_code='b')\"")
    .add_local_dir("backend", remote_path="/root/backend", ignore=["tests", "__pycache__"])
)
app = modal.App("sonora-api", image=image)


@app.function(
    cpu=2, memory=4096, min_containers=0, scaledown_window=300, timeout=300,
    secrets=[modal.Secret.from_dict({"ALLOWED_ORIGINS": "*"})],  # set to your site URL
)
@modal.asgi_app()
def web():
    import sys

    sys.path.insert(0, "/root/backend")
    from app import app as fastapi_app

    return fastapi_app
