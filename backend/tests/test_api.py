from fastapi.testclient import TestClient
from interfaces.api.main import app

client = TestClient(app)

def test_docs_available():
    response = client.get("/docs")
    assert response.status_code == 200