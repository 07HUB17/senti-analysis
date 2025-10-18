// script.js
let model;
let referenceVectors;
const THRESHOLD = 0.65; // 類似度スコアの閾値

const DOM = {
    input: document.getElementById('text-input'),
    analyzeButton: document.getElementById('analyze-button'),
    statusMessage: document.getElementById('status-message'),
    mainSentiment: document.getElementById('main-sentiment'),
    positiveBar: document.getElementById('positive-bar'),
    negativeBar: document.getElementById('negative-bar'),
    neutralBar: document.getElementById('neutral-bar'),
    positiveScore: document.getElementById('positive-score'),
    negativeScore: document.getElementById('negative-score'),
    neutralScore: document.getElementById('neutral-score'),
};

// 英語の基準パターン
const SENTIMENT_PATTERNS = {
    positive: "I absolutely love this! It is fantastic and brings me joy.",
    negative: "This is awful and terrible. I hate it so much.",
    neutral: "The clock is on the wall. It is a piece of furniture."
};

async function initializeModel() {
    DOM.analyzeButton.disabled = true;
    DOM.statusMessage.textContent = "TensorFlowモデルを読み込み中...";
    
    try {
        model = await use.load();
        
        DOM.statusMessage.textContent = "基準となる感情パターンを分析中...";

        // 基準となるパターン文をベクトルに変換
        const patternsArray = Object.values(SENTIMENT_PATTERNS);
        const embeddings = await model.embed(patternsArray);
        
        referenceVectors = {
            positive: embeddings.slice([0, 0], [1, embeddings.shape[1]]),
            negative: embeddings.slice([1, 0], [1, embeddings.shape[1]]),
            neutral: embeddings.slice([2, 0], [1, embeddings.shape[1]]),
        };
        
        embeddings.dispose();
        
        DOM.statusMessage.textContent = "準備完了！文章を入力してください。";
        DOM.analyzeButton.disabled = false;
    
    } catch (error) {
        console.error("モデルの初期化に失敗しました:", error);
        DOM.statusMessage.textContent = "エラー: モデルの初期化に失敗しました。";
    }
}

/**
 * コサイン類似度を計算 (0〜1.0)
 */
function cosineSimilarity(vecA, vecB) {
    const dotProduct = tf.matMul(vecA, vecB.transpose()).dataSync()[0];
    const normA = tf.norm(vecA).dataSync()[0];
    const normB = tf.norm(vecB).dataSync()[0];
    
    // ベクトルがゼロでないことを確認
    if (normA === 0 || normB === 0) return 0;
    
    return dotProduct / (normA * normB);
}

/**
 * ユーザー入力の感情を分析
 */
async function analyzeSentiment() {
    const text = DOM.input.value.trim();
    if (!text) return;

    DOM.analyzeButton.disabled = true;
    DOM.statusMessage.textContent = "感情を分析中...";
    
    // ユーザー入力をベクトルに変換
    const userEmbedding = await model.embed(text);
    
    // 類似度を計算
    const posScore = cosineSimilarity(userEmbedding, referenceVectors.positive);
    const negScore = cosineSimilarity(userEmbedding, referenceVectors.negative);
    const neuScore = cosineSimilarity(userEmbedding, referenceVectors.neutral);
    
    userEmbedding.dispose();

    // スコアを0〜100%に変換
    const scores = {
        positive: Math.max(0, Math.round(posScore * 100)),
        negative: Math.max(0, Math.round(negScore * 100)),
        neutral: Math.max(0, Math.round(neuScore * 100))
    };

    // 最大スコアに基づいて主感情を決定
    let maxScore = 0;
    let sentiment = "Neutral";
    
    for (const key in scores) {
        if (scores[key] > maxScore) {
            maxScore = scores[key];
            sentiment = key.charAt(0).toUpperCase() + key.slice(1);
        }
    }
    
    // 類似度が閾値以下の場合、判定不能とする
    if (maxScore < THRESHOLD * 100) {
        sentiment = "Unclear (Closer to Neutral)";
    }

    updateResultDisplay(sentiment, scores);
    
    DOM.analyzeButton.disabled = false;
    DOM.statusMessage.textContent = "分析が完了しました。";
}

/**
 * 結果をDOMに反映させる
 */
function updateResultDisplay(sentiment, scores) {
    DOM.mainSentiment.textContent = sentiment;
    
    DOM.positiveScore.textContent = `${scores.positive}%`;
    DOM.negativeScore.textContent = `${scores.negative}%`;
    DOM.neutralScore.textContent = `${scores.neutral}%`;

    DOM.positiveBar.style.width = `${scores.positive}%`;
    DOM.negativeBar.style.width = `${scores.negative}%`;
    DOM.neutralBar.style.width = `${scores.neutral}%`;
}


// イベントリスナーと初期処理
DOM.analyzeButton.addEventListener('click', analyzeSentiment);

// アプリ起動時にモデルの初期化を開始
initializeModel();