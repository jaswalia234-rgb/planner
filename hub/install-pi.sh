#!/bin/sh
# Run once on the Pi: sh install-pi.sh
set -e
curl -fsSL https://ollama.com/install.sh | sh
ollama pull llama3.2:3b
echo "Done. Test: ollama run llama3.2:3b 'say hi'"
