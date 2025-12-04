package com.example.bean;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

//T表泛型 能装任意类型
@Data
@AllArgsConstructor
@NoArgsConstructor
public class ResultDTO <T>{
    //用来封装返回给前端的响应状态码
    private int code;
    //用来封装返回给前端的状态信息
    private  String msg;
    //用来封装返回给前端的数据
    private T data;

    public ResultDTO(int code, String msg) {
        this.code = code;
        this.msg = msg;
    }
    public ResultDTO(int code, String msg,T data,T data1) {
        this.code = code;
        this.msg = msg;
    }

    //成功的状态码（Ctrl + D快速复制一行）
    private  static final int SUCCESS_CODE = 200;
    //失败的状态码
    private  static final int ERROR_CODE = 503;
    //成功的状态信息
    private  static final String SUCCESS_MSG = "成功";
    //失败的状态信息
    private  static final String ERROR_MSG = "失败";

    //封装一个成功的方法（带参数）
    public static<T> ResultDTO<T> success(T data){
        return new ResultDTO<>(SUCCESS_CODE,SUCCESS_MSG,data);
    }

    //封装一个成功的方法（带参数）
    public static<T> ResultDTO<T> success(T data,T data1){
        return new ResultDTO<>(SUCCESS_CODE,SUCCESS_MSG,data,data1);
    }
    //封装一个错误的方法（带参数）
    public static<T> ResultDTO<T> error(T data){
        return new ResultDTO<>(ERROR_CODE,ERROR_MSG,data);
    }


    //封装一个成功的方法（带参数）
    public static<T> ResultDTO<T> success(){
        return new ResultDTO<>(SUCCESS_CODE,SUCCESS_MSG);
    }
    //封装一个错误的方法（带参数）
    public static<T> ResultDTO<T> error(){
        return new ResultDTO<>(ERROR_CODE,ERROR_MSG);
    }

}
