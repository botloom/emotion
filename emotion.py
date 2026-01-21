import os
import uuid
from flask import Flask, request, send_file
from PIL import Image
import win32clipboard
import struct

app = Flask(__name__)

UPLOAD_FOLDER = 'uploads'
OUTPUT_FOLDER = 'outputs'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)


def copy_file_path_to_clipboard(file_path):
    file_path = os.path.abspath(file_path)
    path_encoded = file_path.encode('utf-16le')

    offset = 20
    drop_files_header = struct.pack('<IIIII', offset, 0, 0, 1, 1)
    data = drop_files_header + path_encoded + b'\x00\x00'

    win32clipboard.OpenClipboard()
    win32clipboard.EmptyClipboard()
    win32clipboard.SetClipboardData(win32clipboard.CF_HDROP, data)
    win32clipboard.CloseClipboard()

    print(f"已复制文件路径到剪贴板: {file_path}")


@app.route('/upload', methods=['POST'])
def upload_and_convert():
    try:
        file = request.files.get('file')
        keyword = request.form.get('keyword', 'unknown')
        is_static = request.form.get('is_static', 'true') == 'true'

        if not file:
            return {'error': 'No file provided'}, 400

        temp_webp_path = os.path.join(UPLOAD_FOLDER, f"{uuid.uuid4()}.webp")
        file.save(temp_webp_path)

        img = Image.open(temp_webp_path)

        ext = 'png' if is_static else 'gif'
        final_filename = f"{keyword}_{uuid.uuid4().hex[:8]}.{ext}"
        save_path = os.path.join(OUTPUT_FOLDER, final_filename)

        if is_static:
            img.save(save_path, 'PNG')
        else:
            img.save(save_path, 'GIF', save_all=True, optimize=True, loop=0, disposal=2)

        try:
            copy_file_path_to_clipboard(save_path)
            clipboard_status = "路径已复制 (粘贴即动图)"
        except Exception as e:
            print(f"剪贴板失败: {e}")
            clipboard_status = "剪贴板失败 (仅下载)"

        if os.path.exists(temp_webp_path):
            os.remove(temp_webp_path)

        return {
            'status': 'success',
            'download_url': f"/download/{final_filename}",  # 简单的下载路由，或者直接返回流
            'clipboard': clipboard_status
        }

    except Exception as e:
        print(f"Error: {e}")
        return {'error': str(e)}, 500


if __name__ == '__main__':
    print("启动服务 (文件路径剪贴板模式)...")
    app.run(host='0.0.0.0', port=5000, debug=True)