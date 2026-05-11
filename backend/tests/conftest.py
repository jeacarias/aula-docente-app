import os
import pytest
import requests
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / '.env')
# Also load frontend .env to get EXPO_PUBLIC_BACKEND_URL
load_dotenv(Path(__file__).parent.parent.parent / 'frontend' / '.env')


@pytest.fixture(scope='session')
def base_url():
    url = os.environ.get('EXPO_PUBLIC_BACKEND_URL') or os.environ.get('EXPO_BACKEND_URL')
    assert url, 'EXPO_PUBLIC_BACKEND_URL/EXPO_BACKEND_URL not set'
    return url.rstrip('/')


@pytest.fixture
def api_client():
    s = requests.Session()
    s.headers.update({'Content-Type': 'application/json'})
    return s
