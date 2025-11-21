const axios = require('axios');

const API_BASE = 'http://localhost:3000/api';

async function testEmailSystem() {
  console.log('🧪 Test du système de notifications email...\n');

  try {
    // Test 1: Statut du système
    console.log('1. Vérification du statut du système...');
    const statusResponse = await axios.get(`${API_BASE}/status`);
    console.log('✅ Statut:', statusResponse.data);
    console.log('');

    // Test 2: Email simple
    console.log('2. Test d\'email simple...');
    const simpleTest = await axios.post(`${API_BASE}/test-email`, {
      type: 'test',
      severity: 'medium',
      message: 'Test de fonctionnement du système',
      value: '1500',
      threshold: '2000'
    });
    console.log('✅ Test simple:', simpleTest.data);
    console.log('');

    // Test 3: Tous les types d'alertes
    console.log('3. Test de tous les types d\'alertes...');
    const allTests = await axios.post(`${API_BASE}/test-all-alerts`);
    console.log('✅ Tests complets:', JSON.stringify(allTests.data, null, 2));
    console.log('');

    console.log('🎉 Tous les tests ont été lancés!');
    console.log('📧 Vérifiez votre boîte email: michaeltandrify@gmail.com');

  } catch (error) {
    console.error('❌ Erreur lors des tests:', error.response?.data || error.message);
  }
}

testEmailSystem();