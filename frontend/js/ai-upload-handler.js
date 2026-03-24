// AI上传处理逻辑
// 处理图片上传、AI识别和表单提交

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function () {
    initializeUploadHandler();
});

function initializeUploadHandler() {
    const uploadArea = document.getElementById('uploadArea');
    const imageInput = document.getElementById('imageInput');
    const imagePreview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const removeImage = document.getElementById('removeImage');
    const recognizeBtn = document.getElementById('recognizeBtn');
    const aiResult = document.getElementById('aiResult');
    const resultContent = document.getElementById('resultContent');
    const repairForm = document.getElementById('repairForm');
    const submitForm = document.getElementById('submitForm');
    const facilityDescription = document.getElementById('facilityDescription');

    let selectedImage = null;

    // 从本地存储恢复状态
    restoreState();

    // 拖拽上传功能
    uploadArea.addEventListener('dragover', function (e) {
        e.preventDefault();
        uploadArea.style.border = '2px dashed #1a56db';
        uploadArea.style.backgroundColor = 'rgba(26, 86, 219, 0.05)';
    });

    uploadArea.addEventListener('dragleave', function () {
        uploadArea.style.border = '2px dashed #e2e8f0';
        uploadArea.style.backgroundColor = 'transparent';
    });

    uploadArea.addEventListener('drop', function (e) {
        e.preventDefault();
        uploadArea.style.border = '2px dashed #e2e8f0';
        uploadArea.style.backgroundColor = 'transparent';

        if (e.dataTransfer.files.length > 0) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    });

    // 点击上传功能
    uploadArea.addEventListener('click', function () {
        imageInput.click();
    });

    imageInput.addEventListener('change', function () {
        if (this.files.length > 0) {
            handleFileUpload(this.files[0]);
        }
    });

    // 移除图片
    removeImage.addEventListener('click', function () {
        selectedImage = null;
        imagePreview.style.display = 'none';
        recognizeBtn.disabled = true;
        uploadArea.style.display = 'block';
    });

    // 开始AI识别
    recognizeBtn.addEventListener('click', function () {
        if (selectedImage) {
            startAIRecognition(selectedImage, facilityDescription.value);
        }
    });

    // 表单提交
    submitForm.addEventListener('submit', function (e) {
        e.preventDefault();
        submitRepairForm();
    });

    // 处理文件上传
    function handleFileUpload(file) {
        if (!file.type.startsWith('image/')) {
            alert('请上传图片文件');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('图片大小不能超过5MB');
            return;
        }

        selectedImage = file;

        // 显示预览
        const reader = new FileReader();
        reader.onload = function (e) {
            previewImg.src = e.target.result;
            imagePreview.style.display = 'block';
            uploadArea.style.display = 'none';
            recognizeBtn.disabled = false;

            // 保存状态
            saveState();
        };
        reader.readAsDataURL(file);
    }

    // 开始AI识别
    function startAIRecognition(imageFile, description) {
        recognizeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 识别中...';
        recognizeBtn.disabled = true;

        // 调用AI API进行识别
        AI_API.recognizeFacility(imageFile, description)
            .then(result => {
                if (result.success) {
                    displayRecognitionResult(result.data);
                } else {
                    alert('识别失败: ' + result.message);
                }
            })
            .catch(error => {
                console.error('识别错误:', error);
                alert('识别过程中出现错误，请稍后再试');
            })
            .finally(() => {
                recognizeBtn.innerHTML = '<i class="fas fa-robot"></i> 开始AI识别';
                recognizeBtn.disabled = false;
            });
    }

    // 显示识别结果
    function displayRecognitionResult(result) {
        const confidencePercentage = Math.round(result.confidence * 100);

        resultContent.innerHTML = `
            <div class="ai-result-item">
                <strong>设施类型:</strong> ${result.type}
            </div>
            <div class="ai-result-item">
                <strong>损坏类型:</strong> ${result.damage}
            </div>
            <div class="ai-result-item">
                <strong>识别置信度:</strong> ${confidencePercentage}%
            </div>
            <div class="ai-result-item">
                <strong>维修建议:</strong> ${result.suggestion}
            </div>
            <div class="ai-result-item">
                <strong>物品描述:</strong> ${result.description}
            </div>
        `;

        aiResult.style.display = 'block';
        repairForm.style.display = 'block';

        // 自动填充表单
        document.getElementById('facilityType').value = result.type;
        document.getElementById('damageType').value = result.damage;
        document.getElementById('description').value = result.description;

        // 尝试从设施描述中提取位置信息
        if (facilityDescription.value) {
            // 简单的位置提取逻辑
            const description = facilityDescription.value;
            // 查找包含位置信息的关键词
            const locationKeywords = ['小区', '街道', '路', '巷', '号', '楼', '栋', '单元', '附近', '旁边'];

            for (const keyword of locationKeywords) {
                if (description.includes(keyword)) {
                    // 提取包含关键词的部分作为位置
                    const parts = description.split(keyword);
                    if (parts.length > 1) {
                        // 取关键词前后的部分作为位置
                        let location = parts[0].trim() + keyword + parts[1].split(/[,，。.！!？?]/)[0].trim();
                        document.getElementById('location').value = location;
                        break;
                    }
                }
            }
        }

        // 保存状态
        saveState();
    }

    // 提交报修表单
    function submitRepairForm() {
        // 手动验证所有必填字段
        const facilityType = document.getElementById('facilityType').value;
        const damageType = document.getElementById('damageType').value;
        const location = document.getElementById('location').value;
        const description = document.getElementById('description').value;

        // 验证逻辑
        if (!facilityType) {
            alert('请选择设施类型');
            document.getElementById('facilityType').focus();
            return;
        }

        if (!damageType) {
            alert('请选择损坏类型');
            document.getElementById('damageType').focus();
            return;
        }

        if (!location.trim()) {
            alert('请填写位置信息');
            document.getElementById('location').focus();
            return;
        }

        if (!description.trim()) {
            alert('请填写问题描述');
            document.getElementById('description').focus();
            return;
        }

        const repairData = {
            facilityType: facilityType,
            damageType: damageType,
            location: location,
            description: description,
            submitTime: new Date().toISOString(),
            status: '待处理'
        };

        // 保存到本地存储
        saveRepairRecord(repairData);

        // 显示成功消息
        alert('报修提交成功！');

        // 重置表单
        submitForm.reset();
        selectedImage = null;
        imagePreview.style.display = 'none';
        uploadArea.style.display = 'block';
        recognizeBtn.disabled = true;
        aiResult.style.display = 'none';
        repairForm.style.display = 'none';
        facilityDescription.value = '';

        // 清除状态
        localStorage.removeItem('aiUploadState');
    }

    // 保存报修记录
    function saveRepairRecord(repairData) {
        const repairRecords = JSON.parse(localStorage.getItem('repairRecords') || '[]');
        const newRecord = {
            id: Date.now().toString(),
            ...repairData
        };
        repairRecords.push(newRecord);
        localStorage.setItem('repairRecords', JSON.stringify(repairRecords));
    }

    // 保存状态到本地存储
    function saveState() {
        const state = {
            facilityDescription: facilityDescription.value,
            facilityType: document.getElementById('facilityType').value,
            damageType: document.getElementById('damageType').value,
            location: document.getElementById('location').value,
            description: document.getElementById('description').value,
            imagePreview: imagePreview.style.display === 'block',
            aiResult: aiResult.style.display === 'block',
            repairForm: repairForm.style.display === 'block',
            imageSrc: previewImg.src
        };
        localStorage.setItem('aiUploadState', JSON.stringify(state));
    }

    // 从本地存储恢复状态
    function restoreState() {
        const savedState = localStorage.getItem('aiUploadState');
        if (savedState) {
            try {
                const state = JSON.parse(savedState);

                // 恢复表单数据
                facilityDescription.value = state.facilityDescription || '';
                document.getElementById('facilityType').value = state.facilityType || '';
                document.getElementById('damageType').value = state.damageType || '';
                document.getElementById('location').value = state.location || '';
                document.getElementById('description').value = state.description || '';

                // 恢复界面状态
                if (state.imagePreview) {
                    imagePreview.style.display = 'block';
                    uploadArea.style.display = 'none';
                    recognizeBtn.disabled = false;
                    if (state.imageSrc) {
                        previewImg.src = state.imageSrc;
                    }
                }

                if (state.aiResult) {
                    aiResult.style.display = 'block';
                }

                if (state.repairForm) {
                    repairForm.style.display = 'block';
                }
            } catch (error) {
                console.error('恢复状态失败:', error);
                // 清除损坏的状态
                localStorage.removeItem('aiUploadState');
            }
        }
    }
}
