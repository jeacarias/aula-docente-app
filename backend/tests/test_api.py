import pytest

# Test health endpoint
class TestHealth:
    def test_root_ok(self, api_client, base_url):
        r = api_client.get(f"{base_url}/api/", timeout=20)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get('ok') is True
        assert 'message' in data


# Test AI chat endpoint (Gemini 3 Flash via Emergent LLM Key)
class TestAIChat:
    def test_chat_basic_spanish(self, api_client, base_url):
        payload = {"session_id": "TEST_session_chat_1", "message": "Hola, dime una idea breve para clase de matemáticas"}
        r = api_client.post(f"{base_url}/api/ai/chat", json=payload, timeout=120)
        assert r.status_code == 200, r.text
        data = r.json()
        assert 'reply' in data
        assert isinstance(data['reply'], str)
        assert len(data['reply'].strip()) > 5

    def test_chat_missing_fields(self, api_client, base_url):
        r = api_client.post(f"{base_url}/api/ai/chat", json={"message": "hola"}, timeout=20)
        assert r.status_code in (400, 422)


# Test AI suggest endpoint for pedagogical suggestions
class TestAISuggest:
    def test_suggest_returns_spanish_suggestion(self, api_client, base_url):
        payload = {"tema": "Sustracción de enteros", "materia": "Matemáticas", "grado": "7"}
        r = api_client.post(f"{base_url}/api/ai/suggest", json=payload, timeout=120)
        assert r.status_code == 200, r.text
        data = r.json()
        assert 'sugerencia' in data
        assert isinstance(data['sugerencia'], str)
        assert len(data['sugerencia'].strip()) > 20

    def test_suggest_missing_tema(self, api_client, base_url):
        r = api_client.post(f"{base_url}/api/ai/suggest", json={"materia": "Matemáticas"}, timeout=20)
        assert r.status_code in (400, 422)
