package com.example.controller;


import com.example.bean.ResultDTO;
import org.apache.commons.io.FilenameUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.util.UUID;

@RestController
public class UploadController {
//文件上传必须使用post请求
    @PostMapping("/upload")
    public ResultDTO upload(MultipartFile file){
//        获取源文件名称
        String originalFilename = file.getOriginalFilename();
//        获取文件后缀
        String end = FilenameUtils.getExtension(originalFilename);
//        生成新文件名称的前缀
        String prefix = UUID.randomUUID().toString().replaceAll("-","");
//        拼装新文件名称
        String newName = prefix+"."+end;
//        图片存储目的地
        String path="C:/upload/activity";
//        创建目标空文件
        File ff = new File(path,newName);
//        文件复制
        try {
            file.transferTo(ff);
        } catch (IOException e) {
            e.printStackTrace();
        }
        String responsePath = "/pics/" + newName;

        return ResultDTO.success(responsePath);
    }

}
